// TC_GRBI_014: Purchase M.R.P accepts 9999999.99 and rejects more (max length 10, numeric with decimal)   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) filled the values programmatically (fill skips the key filter of
// the field) and never checked that nothing was saved.
// Flow as seen live: TC_GRBI_030 (passed 18-Nov-2026, QA GST Grocery): Alt+P -> Select Party -> QA_Supplier_Reg -> Start Manual
// Entry -> Invoice No. Enter, Enter -> Product cell (type the item, Enter): the cursor is on M.R.P.
// The values are TYPED key by key (as a user does), so the field's own length / number filter applies.
// Test data the script makes itself: a NEW Invoice No. per run (QA-G14_<ddHHmmss>); supplier created when missing.
// TODO live: the M.R.P cell id (#txt-mrp-<row>, the grid's #txt-<col-id>-<row> pattern).
// Not destructive: the bill is closed without saving.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const CO = 'QA GST Grocery';
const SUPPLIER = 'QA_Supplier_Reg';
const ITEM = 'QA_Item_GST12';
const MRP = '#txt-mrp-0';

/** Alt+P -> 'Select Party' -> the supplier (created when missing) -> Enter -> 'Start Manual Entry' when asked. */
async function newPurchase(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+p', { note: 'New Purchase Bill (Alt+P)' });
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await td.pickOrCreateSupplier(app, SUPPLIER);
  await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party ${SUPPLIER}` });
}

/** What the app says from now on: toasts, open windows and red field messages. */
function listen(app: App): () => Promise<string> {
  const toasts = os.watchToasts(app);
  return async () => {
    const page = app.page;
    const wins = await page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[]);
    const errs = await page.locator('.text-danger:visible, .invalid-feedback:visible, .error-msg:visible').allInnerTexts().catch(() => [] as string[]);
    const said = [await toasts(), ...wins, ...errs].map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | ');
    await app.note(`App said: ${said || '(nothing)'}`);
    return said;
  };
}

/** M.R.P: select all (Ctrl+A) and type `text` key by key (no Enter); returns what the field keeps. */
async function typeMrp(app: App, text: string): Promise<string> {
  await app.press('Control+a', { target: MRP });
  for (const ch of text) await app.press(ch, { target: MRP, note: `M.R.P: type ${text}` });
  await app.sleep(1);
  return app.readValue(MRP, 'mrp_kept', { note: 'what the M.R.P field keeps' });
}

test('Purchase M.R.P accepts 9999999.99 and rejects more (max length 10, numeric with decimal)',
  { tag: ['@TC_GRBI_014', '@p2', '@purchase', '@grocery', '@mrp'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_014', createsData: false });
  const inv = os.freshName('QA-G14');
  await app.useCompany(CO);

  try {
    await test.step("1-2. Press Alt+P (or Purchase > Bill > Create): the 'Select Party' window opens; pick QA_Supplier_Reg and press Enter; if 'How would you like to create your purchase bill?' appears click 'Start Manual Entry'", async () => {
      await newPurchase(app);
    });

    await test.step('3. Invoice No. QA-G14, Enter, Enter', async () => {
      await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv} (QA-G14 + run time)` });
      await app.press('Enter', { target: 'input[id^="txtentryNo"]' });
      await app.sleep(1.5);
      await app.press('Enter', { note: 'Invoice Date: today' });
      await app.sleep(2);
    });

    await test.step('4. Product: QA_Item_GST12, Enter', async () => {
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell' });
      for (const ch of ITEM) await app.press(ch, { note: `Product: type ${ITEM}` });
      await app.sleep(2);
      await app.assertVisible(`xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="${ITEM}"]`, { note: `${ITEM} in the item list` });
      await app.press('Enter', { note: `Take ${ITEM}` });
      await app.sleep(2);
      await app.assertVisible(MRP, { note: 'cursor on M.R.P' });
    });

    await test.step('5. In M.R.P select all (Ctrl+A) and type 9999999.99; look at the field', async () => {
      const kept = await typeMrp(app, '9999999.99');
      if (!app.failed) expect(kept.replace(/,/g, ''), '9999999.99 is accepted (10 characters, 2 decimals)').toBe('9999999.99');
    });

    await test.step('6. Select all and type 10000000.00; look at what the field keeps / any message', async () => {
      const said = listen(app);
      const kept = await typeMrp(app, '10000000.00');
      const msg = await said();
      if (!app.failed) {
        const tookIt = os.num(kept) > 9999999.99;     // a value above the maximum is kept
        expect(tookIt && !/\S/.test(msg), `10000000.00 is not accepted: the field keeps "${kept}"${msg ? `, message "${msg}"` : ', no message'}`).toBe(false);
      }
    });

    await test.step('7. Select all and type abc; look at the field', async () => {
      const kept = await typeMrp(app, 'abc');
      if (!app.failed) expect(kept, 'letters are not typed into the M.R.P field (numeric only)').not.toMatch(/[a-z]/i);
    });

    await test.step('8. Close the bill with Esc and answer Yes (no save)', async () => {
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(1);
      await app.click('#btnYes', { optional: true, insideModal: true, note: 'leave without saving: Yes' });
      await app.sleep(1.5);
      await os.home(app);
      // expected: nothing is saved - no purchase bill with this run's Invoice No. in the list
      await pur.purchaseBillList(app);
      await app.fill('#SearchBox >> visible=true', inv.slice(0, 16), { note: `Search ${inv}` });
      await app.sleep(2.5);
      if (!app.failed) expect(await app.page.locator(pur.billRow(inv)).count(), `no purchase bill ${inv} was saved`).toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
