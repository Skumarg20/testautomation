// TC_GRBI_036: Purchase batch window: M.R.P below Rate A / B / C shows the matching 'greater than or equal to Rate X' error   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) did not set CR 4163 and did not clear Rate A / B between the checks.
// Flow as seen live: TC_GRBI_030 (passed 18-Nov-2026, QA GST Grocery): Alt+P -> Select Party -> QA_Supplier_Reg -> Start Manual
// Entry -> Invoice No. Enter, Enter -> Product cell (type the item, Enter) -> M.R.P -> #txt-quantity-0 -> Free -> Rate -> Disc %
// -> 'M.R.P Details' window (#txtmrp M.R.P, #txtratea Sale Rate / Rate A; #txtrateb, #txtratec from the old AI script).
// Setting: Control Room 'Billing rate greater then M.R.P on purchase' (CR 4163) = No; the fixture puts the value found back.
// Test data the script makes itself: a NEW Invoice No. per run (QA-G36_<ddHHmmss>); supplier created when missing.
// QUESTION: the precondition 'Rate-B and Rate-C enabled (Item > Create > gear > Rate > Rate Info > Configure)' is NOT done by
// the script: that Configure window was never recorded. When #txtrateb / #txtratec are not in the window the step fails.
// QUESTION: the Rate B / Rate C message texts are the Pur. Rate template with the rate name (knowledge/case_review.md: not
// confirmed); the sheet's texts are asserted.
// Not destructive: the bill is closed without saving (the setting is put back).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const CO = 'QA GST Grocery';
const SUPPLIER = 'QA_Supplier_Reg';
const ITEM = 'QA_Item_GST12';
const WIN = 'ngb-modal-window:visible:has-text("M.R.P Details")';

/** Alt+P -> 'Select Party' -> the supplier (created when missing) -> Enter -> 'Start Manual Entry' when asked. */
async function newPurchase(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+p', { note: 'New Purchase Bill (Alt+P)' });
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await td.pickOrCreateSupplier(app, SUPPLIER);
  await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party ${SUPPLIER}` });
}

/** Invoice No. `inv`, Enter; Invoice Date Enter (today). */
async function invoiceNo(app: App, inv: string): Promise<void> {
  await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv}` });
  await app.press('Enter', { target: 'input[id^="txtentryNo"]' });
  await app.sleep(1.5);
  await app.press('Enter', { note: 'Invoice Date: today' });
  await app.sleep(2);
}

/** Number cell `col` of line 1 (#txt-<col>-0): select all, type the keys, Enter. */
async function cell(app: App, col: string, value: string | number): Promise<void> {
  const box = `#txt-${col}-0`;
  await app.press('Control+a', { target: box });
  for (const ch of String(value)) await app.press(ch, { target: box, note: `${col} = ${value}` });
  await app.press('Enter', { target: box });
  await app.sleep(1.2);
}

/** Line 1: QA_Item_GST12 (typed, Enter); M.R.P Enter; Qty `qty`; Free Enter; Rate `rate`; Disc % Enter: 'M.R.P Details' opens. */
async function toMrpDetails(app: App, qty: number, rate: number): Promise<void> {
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell' });
  for (const ch of ITEM) await app.press(ch, { note: `Product: type ${ITEM}` });
  await app.sleep(2);
  await app.assertVisible(`xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="${ITEM}"]`, { note: `${ITEM} in the item list` });
  await app.press('Enter', { note: `Take ${ITEM}` });
  await app.sleep(2);
  await app.press('Enter', { note: 'M.R.P: as offered' });
  await app.sleep(1.2);
  await cell(app, 'quantity', qty);
  await app.press('Enter', { target: '#txt-free-0', note: 'Free: Enter' });
  await app.sleep(1);
  await cell(app, 'salePurchaseRate', rate);
  await app.click('#dontStore', { optional: true, insideModal: true, note: "Update Change Rate: Don't Store (when asked)" });
  await app.press('Enter', { note: 'Disc %: Enter' });
  await app.waitText('M.R.P Details', { note: "'M.R.P Details' window" });
  await app.sleep(1.5);
}

/** A box of the M.R.P Details window: select all, type `value`, Tab. */
async function winBox(app: App, box: string, value: number | string): Promise<void> {
  await app.click(`${WIN} >> ${box}`, { insideModal: true, note: box });
  await app.press('Control+a', { target: box });
  for (const ch of String(value)) await app.press(ch, { target: box, note: `${box} = ${value}` });
  await app.press('Tab', { target: box });
  await app.sleep(1.5);
}

/** Text of the M.R.P Details window (its red field messages included). */
async function winText(app: App): Promise<string> {
  const t = ((await app.page.locator(WIN).last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
  await app.note(`M.R.P Details: ${t.slice(0, 500)}`);
  return t;
}

/** Esc out of the window, close the bill with Esc + Yes, dashboard. */
async function closeBill(app: App): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await app.press('Escape', { optional: true, note: 'Esc' });
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'leave without saving: Yes' });
    await app.sleep(1.5);
  }
  await os.home(app);
}

test("Purchase batch window: M.R.P below Rate A / B / C shows the matching 'greater than or equal to Rate X' error",
  { tag: ['@TC_GRBI_036', '@p2', '@purchase', '@grocery', '@mrp'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_036', createsData: false });
  const inv = os.freshName('QA-G36');
  await app.useCompany(CO);
  await app.ensureSetting('Billing rate greater then M.R.P on purchase = No');

  try {
    await test.step("1-2. Press Alt+P (or Purchase > Bill > Create): the 'Select Party' window opens; pick QA_Supplier_Reg and press Enter; if 'How would you like to create your purchase bill?' appears click 'Start Manual Entry'", async () => {
      await newPurchase(app);
    });

    await test.step('3. Invoice No. QA-G<case no.>, Enter, Enter', async () => {
      await invoiceNo(app, inv);
    });

    await test.step("4. Product QA_Item_GST12, Enter; M.R.P Enter; Qty 1; Free Enter; Rate 80; Disc % Enter: the 'M.R.P Details' (batch) window opens", async () => {
      await toMrpDetails(app, 1, 80);
    });

    await test.step('5. Type Sale Rate (Rate A) 95, M.R.P 90; Tab; read the M.R.P error', async () => {
      await winBox(app, '#txtratea', 95);
      await winBox(app, '#txtmrp', 90);
      const t = await winText(app);
      if (!app.failed) expect(t, "'M.R.P should be greater than or equal to Rate A.'").toMatch(/M\.R\.P should be greater than or equal to Rate A\./);
    });

    await test.step('6. Set Rate A 0, Rate B 95, M.R.P 90; Tab; read', async () => {
      await winBox(app, '#txtratea', 0);
      await winBox(app, '#txtrateb', 95);
      await winBox(app, '#txtmrp', 90);
      const t = await winText(app);
      if (!app.failed) expect(t, "'M.R.P should be greater than or equal to Rate B.'").toMatch(/M\.R\.P should be greater than or equal to Rate B\./);
    });

    await test.step('7. Set Rate B 0, Rate C 95, M.R.P 90; Tab; read', async () => {
      await winBox(app, '#txtrateb', 0);
      await winBox(app, '#txtratec', 95);
      await winBox(app, '#txtmrp', 90);
      const t = await winText(app);
      if (!app.failed) expect(t, "'M.R.P should be greater than or equal to Rate C.'").toMatch(/M\.R\.P should be greater than or equal to Rate C\./);
    });

    await test.step('8. Esc; close the bill with Esc + Yes; switch Rate-B / C off again', async () => {
      await closeBill(app);
      // Rate-B / C were not switched on by the script (see QUESTION above): nothing to switch off
    });
  } finally {
    await app.cleanup(async () => {
      await closeBill(app);
    });
  }
});
