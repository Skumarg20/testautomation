// TC_GRBI_017: Zero purchase rate asks 'Do you want to continue with 0 Rate?'   (P1)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) did not check where the cursor goes after No, nor that nothing is saved.
// Flow as seen live: TC_GRBI_030 (passed 18-Nov-2026, QA GST Grocery): Alt+P -> Select Party -> QA_Supplier_Reg -> Start Manual
// Entry -> Invoice No. Enter, Enter -> Product cell (type the item, Enter) -> M.R.P -> #txt-quantity-0 -> Free -> Rate -> Disc %.
// Test data the script makes itself: a NEW Invoice No. per run (QA-G17_<ddHHmmss>); supplier created when missing.
// Setting: 'Indicate if Billing Rate is Zero' is left as found (sheet: the scan shows Indicate On Item, the default); the
// Control Room has three rows with that label (ddl3015 / 3043 / 3080) and which one is the purchase row is not known.
// QUESTION: the purchase wording is not known (sheet: case text 'Do you want to continue with 0 Rate?', sale bill 'Are you
// sure you want to go with 0 rate?'; knowledge/case_review.md: the item-level confirm may need 'Indicate On Item and Bill').
// The spec asserts the sheet's words: a confirmation to continue / go with 0 rate.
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
const ZERO_RATE = /(continue|go) with 0 rate/i;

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

test("Zero purchase rate asks 'Do you want to continue with 0 Rate?'",
  { tag: ['@TC_GRBI_017', '@p1', '@purchase', '@grocery', '@rate'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_017', createsData: false });
  const inv = os.freshName('QA-G17');
  let asked = '';
  await app.useCompany(CO);

  try {
    await test.step("1-2. Press Alt+P (or Purchase > Bill > Create): the 'Select Party' window opens; pick QA_Supplier_Reg and press Enter; if 'How would you like to create your purchase bill?' appears click 'Start Manual Entry'", async () => {
      await newPurchase(app);
    });

    await test.step('3. Invoice No. QA-G17, Enter, Enter', async () => {
      await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv} (QA-G17 + run time)` });
      await app.press('Enter', { target: 'input[id^="txtentryNo"]' });
      await app.sleep(1.5);
      await app.press('Enter', { note: 'Invoice Date: today' });
      await app.sleep(2);
    });

    await test.step('4. Product QA_Item_GST12, Enter; M.R.P Enter', async () => {
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell' });
      for (const ch of ITEM) await app.press(ch, { note: `Product: type ${ITEM}` });
      await app.sleep(2);
      await app.assertVisible(`xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="${ITEM}"]`, { note: `${ITEM} in the item list` });
      await app.press('Enter', { note: `Take ${ITEM}` });
      await app.sleep(2);
      await app.press('Enter', { note: 'M.R.P: as offered' });
      await app.sleep(1.2);
    });

    await test.step('5. Qty = 5, Enter; Free Enter', async () => {
      await cell(app, 0, 'quantity', 5);
      await app.press('Enter', { target: '#txt-free-0', note: 'Free: Enter' });
      await app.sleep(1);
    });

    await test.step('6. Rate: select all, type 0, Enter', async () => {
      await cell(app, 0, 'salePurchaseRate', 0);
    });

    await test.step('7. Press Enter on the discount column(s)', async () => {
      // Disc 1.% (and Disc 2 when shown) until the confirmation opens
      for (let i = 0; i < 2; i++) {
        await app.press('Enter', { unlessText: 'with 0 ', note: 'Disc %: Enter' });
        await app.sleep(1.5);
      }
      await app.assertVisible('xpath=//ngb-modal-window[contains(translate(.,"RATE","rate")," 0 rate")]', { note: 'a confirmation about the 0 rate is open' });
    });

    await test.step('8. Read the confirmation; click No', async () => {
      asked = ((await app.page.locator('ngb-modal-window:visible').last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
      await app.note(`Confirmation: ${asked}`);
      if (!app.failed) expect(asked, "after the discount column a confirmation asks to continue with 0 rate ('Do you want to continue with 0 Rate?')").toMatch(ZERO_RATE);
      await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnNo" or normalize-space()="No"]', { insideModal: true, note: 'No' });
      await app.sleep(1.5);
    });

    await test.step('9. Check where the cursor is', async () => {
      await app.assertVisible('#txt-salePurchaseRate-0:focus', { note: 'No returns the cursor to Rate' });
    });

    await test.step('10. Close with Esc + Yes (no save)', async () => {
      for (let i = 0; i < 2; i++) {
        await app.press('Escape', { optional: true, note: 'Esc' });
        await app.sleep(1);
        await app.click('#btnYes', { optional: true, insideModal: true, note: 'leave without saving: Yes' });
        await app.sleep(1.5);
      }
      await os.home(app);
      // expected: nothing is saved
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
