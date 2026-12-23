// TC_GRBI_015: Purchase M.R.P is mandatory on a Kirana purchase row   (P1)
// Source: test-cases/trades/trade_grocery_billing.yaml (draft case, no YAML steps) + backend/config/case_details.json (the sheet
// steps below, word for word).
// Flow as seen live: TC_GRBI_030 (passed 18-Nov-2026, QA GST Grocery): Alt+P -> Select Party -> QA_Supplier_Reg -> Start Manual
// Entry -> Invoice No. Enter, Enter -> Product cell (type the item, Enter) -> M.R.P -> #txt-quantity-0 -> Free -> Rate -> Disc %
// -> 'M.R.P Details' window. Item create: lib/testData.ensureItem (Create Item steps of masters/TC_CMAS_063, passed).
// Test data the script makes itself: a NEW item with no M.R.P per run (QA_GRBI_NoMRP_<ddHHmmss>; Unit PCS, the first HSN, a
// GST tax category, Company Others - the sheet's HSN 12345678 / QA_Agency are not needed for an item without M.R.P), and a
// NEW Invoice No. (QA-G15_<ddHHmmss>).
// QUESTION: the exact message for M.R.P 0 is not known (sheet: UNVERIFIED); the spec asserts that the app asks for an
// M.R.P (a window or message naming M.R.P) and that no bill is saved.
// TODO live: the M.R.P cell id (#txt-mrp-<row>, the grid's #txt-<col-id>-<row> pattern).
// Destructive: creates one item; no bill is saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const CO = 'QA GST Grocery';
const SUPPLIER = 'QA_Supplier_Reg';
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

/** Number cell `col` of line `row` (#txt-<col>-<row>): select all, type the keys, Enter. */
async function cell(app: App, row: number, col: string, value: string | number): Promise<void> {
  const box = `#txt-${col}-${row}`;
  await app.press('Control+a', { target: box });
  for (const ch of String(value)) await app.press(ch, { target: box, note: `${col} = ${value}` });
  await app.press('Enter', { target: box });
  await app.sleep(1.2);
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

test('Purchase M.R.P is mandatory on a Kirana purchase row',
  { tag: ['@TC_GRBI_015', '@p1', '@purchase', '@grocery', '@mrp'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_015', createsData: true });
  const item = os.freshName('QA_GRBI_NoMRP');
  const inv = os.freshName('QA-G15');
  let said = listen(app);
  await app.useCompany(CO);
  // precondition data (sheet): an item with M.R.P 0.00 (blank)
  await td.ensureItem(app, item);

  try {
    await test.step("1-2. Press Alt+P (or Purchase > Bill > Create): the 'Select Party' window opens; pick QA_Supplier_Reg and press Enter; if 'How would you like to create your purchase bill?' appears click 'Start Manual Entry'", async () => {
      await newPurchase(app);
    });

    await test.step('3. Invoice No. QA-G15, Enter, Enter', async () => {
      await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv} (QA-G15 + run time)` });
      await app.press('Enter', { target: 'input[id^="txtentryNo"]' });
      await app.sleep(1.5);
      await app.press('Enter', { note: 'Invoice Date: today' });
      await app.sleep(2);
    });

    await test.step('4. Product: QA_GRBI_NoMRP, Enter: the cursor stops on M.R.P (blank / 0.00)', async () => {
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell' });
      for (const ch of item) await app.press(ch, { note: `Product: type ${item}` });
      await app.sleep(2);
      await app.assertVisible(`xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="${item}"]`, { note: `${item} in the item list` });
      await app.press('Enter', { note: `Take ${item}` });
      await app.sleep(2);
      await app.assertVisible(`${MRP}:focus`, { note: 'the cursor stops on M.R.P' });
      const mrp = await app.readValue(MRP, 'mrp_offered');
      if (!app.failed) expect(os.num(mrp), 'M.R.P is blank / 0.00 for the new item').toBe(0);
    });

    await test.step('5. Leave M.R.P 0.00 and press Enter', async () => {
      await app.press('Enter', { target: MRP, note: 'M.R.P 0.00: Enter' });
      await app.sleep(1.5);
    });

    await test.step('6. Qty = 5, Enter; Free Enter; Rate = 50, Enter; Disc % Enter', async () => {
      said = listen(app);
      await cell(app, 0, 'quantity', 5);
      await app.press('Enter', { target: '#txt-free-0', note: 'Free: Enter' });
      await app.sleep(1);
      await cell(app, 0, 'salePurchaseRate', 50);
      await app.press('Enter', { note: 'Disc %: Enter' });
      await app.sleep(2);
    });

    await test.step('7. Look at the M.R.P Details window / any prompt', async () => {
      await app.screenshot('TC_GRBI_015_mrp_prompt');
      const msg = await said();
      if (app.failed) return;
      if (await app.page.locator('ngb-modal-window #txtmrp').isVisible().catch(() => false)) {
        // the M.R.P Details window: its M.R.P box is still to fill (0 / blank)
        const box = await app.readValue('ngb-modal-window #txtmrp', 'mrp_details');
        expect(os.num(box), 'M.R.P Details window opens with the M.R.P still to fill (0.00)').toBe(0);
      } else {
        expect(msg, 'the user is asked for an M.R.P (M.R.P prompt)').toMatch(/M\.?R\.?P/i);
      }
    });

    await test.step('8. Press F10 / End and read the message', async () => {
      said = listen(app);
      await app.click('button[id^="btnSave"] >> visible=true', { optional: true, note: 'F10 / End Save' });
      await app.press('F10', { optional: true, note: 'F10 (when the Save button is behind a window)' });
      await app.sleep(2.5);
      const msg = await said();
      if (app.failed) return;
      expect(msg, 'no save with M.R.P 0').not.toMatch(/saved successfully/i);
      expect(msg, 'the row with M.R.P 0 cannot be saved: the app asks for the M.R.P').toMatch(/M\.?R\.?P/i);
    });

    await test.step('9. Close with Esc + Yes (do not save)', async () => {
      for (let i = 0; i < 2; i++) {
        await app.press('Escape', { optional: true, note: 'Esc' });
        await app.sleep(1);
        await app.click('#btnYes', { optional: true, insideModal: true, note: 'leave without saving: Yes' });
        await app.sleep(1.5);
      }
      await os.home(app);
      // expected: no purchase bill is saved
      await pur.purchaseBillList(app);
      await app.fill('#SearchBox >> visible=true', inv.slice(0, 16), { note: `Search ${inv}` });
      await app.sleep(2.5);
      if (!app.failed) expect(await app.page.locator(pur.billRow(inv)).count(), `no purchase bill ${inv} was saved`).toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.deleteBill(app, inv);   // only when a defect saved it anyway (every step optional)
      await os.home(app);
    });
  }
});
