// TC_GRBI_028: Decimal quantity accepted only for items with 'Unit in Decimal' = Yes (loose grocery)   (P1)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) used fixed item names that a rerun finds already made.
// Item create: the Create Item steps of lib/testData.ensureItem (masters/TC_CMAS_063, passed) plus 'Unit in Decimal'
// (select #deciaml, formControlName Decimal - knowledge/inventory.yaml). Purchase flow as TC_GRBI_030 (passed); sale flow as
// lib/invoiceTemplateSteps.groceryBill (Alt+N, Select Party QA_Party_Debtor, type the item, Enter, 'Closing Qty.' window).
// Test data the script makes itself: two NEW items per run (QA_GRBI_SugarLoose_<ddHHmmss> with Unit in Decimal = Yes,
// QA_GRBI_Soap100_<ddHHmmss> with No; Unit PCS, the first HSN, a GST tax category, Company Others in place of QA_Agency)
// and a NEW Invoice No. (QA-G28_<ddHHmmss>).
// TODO live: on the sale bill a new item has no stock - the 'Closing Qty.' lot window is answered only when it shows.
// Destructive: creates two items; no bill is saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const CO = 'QA GST Grocery';
const SUPPLIER = 'QA_Supplier_Reg';
const PARTY = 'QA_Party_Debtor';

/** Item List (Alt+I) > F2: a new item with Unit PCS, 'Unit in Decimal' = `decimal`, first HSN, a tax category, Company Others. */
async function createItem(app: App, item: string, decimal: 'Yes' | 'No'): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) await app.fill('#txtItemCode', item.slice(0, 20), { note: 'Item Code' });
  await app.fill('#txtProduct', item, { note: `Product ${item}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.select('#deciaml', decimal, { note: `Unit in Decimal = ${decimal}` });
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take a tax category' });
  await app.sleep(1.5);
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
}

/** Leave the open bill without saving (Esc + Yes), then the dashboard. */
async function closeBill(app: App): Promise<void> {
  for (let i = 0; i < 2; i++) {
    await app.press('Escape', { optional: true, note: 'Esc' });
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'leave without saving: Yes' });
    await app.sleep(1.5);
  }
  await os.home(app);
}

/** Type `text` key by key into the open box `box` (after select all), Enter. */
async function typeKeys(app: App, box: string, text: string): Promise<void> {
  await app.press('Control+a', { target: box });
  for (const ch of text) await app.press(ch, { target: box, note: `${box}: ${text}` });
  await app.press('Enter', { target: box });
  await app.sleep(1.5);
}

/** Line `row` of the open bill: type the item and take it; on purchase type M.R.P `mrp`; type Qty 2.5, Enter; returns
 *  { qty shown, message }. */
async function decimalLine(app: App, row: number, item: string, mrp: number | null): Promise<{ qty: string; said: string }> {
  const toasts = os.watchToasts(app);
  if (mrp !== null) await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="itemLinkID"])[1]`, { note: `Product cell of line ${row + 1}` });
  for (const ch of item) await app.press(ch, { note: `Product: type ${item}` });
  await app.sleep(2);
  await app.assertVisible(`xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="${item}"]`, { note: `${item} in the item list` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(2);
  if (mrp !== null) await typeKeys(app, `#txt-mrp-${row}`, String(mrp));
  else await app.press('Enter', { optional: true, ifText: 'Closing Qty.', note: 'Take the M.R.P lot (when shown)' });
  await app.sleep(1);
  await typeKeys(app, `#txt-quantity-${row}`, '2.5');
  const qty = await app.readValue(`xpath=(//div[@row-index="${row}"]//div[@col-id="quantity"])[1]`, `qty_${row + 1}`, { note: `Qty of ${item}` });
  const said = `${await toasts()} ${(await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[])).join(' ')}`.replace(/\s+/g, ' ').trim();
  await app.note(`${item}: Qty shows "${qty}", said "${said}"`);
  await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { optional: true, insideModal: true, note: 'Alert: OK (when shown)' });
  return { qty, said };
}

/** Sugar keeps 2.50; Soap does not keep the decimal (a whole number kept, or an error). */
function check(where: string, sugar: { qty: string }, soap: { qty: string; said: string }): void {
  expect.soft(os.num(sugar.qty), `${where}: decimal item keeps 2.50`).toBe(2.5);
  expect.soft(os.num(soap.qty) === 2.5 && !soap.said, `${where}: whole-number item does not accept 2.5 (kept "${soap.qty}")`).toBe(false);
}

test("Decimal quantity accepted only for items with 'Unit in Decimal' = Yes (loose grocery)",
  { tag: ['@TC_GRBI_028', '@p1', '@purchase', '@grocery', '@quantity'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_028', createsData: true });
  const sugar = os.freshName('QA_GRBI_SugarLoose');
  const soap = os.freshName('QA_GRBI_Soap100');
  await app.useCompany(CO);

  try {
    await test.step("1. Create the two items (Alt+I, F2, name, Unit, 'Unit in Decimal', HSN, Tax Category, Company; F10; opening stock No)", async () => {
      await createItem(app, sugar, 'Yes');
      await createItem(app, soap, 'No');
    });

    await test.step("2-3. Press Alt+P (or Purchase > Bill > Create): the 'Select Party' window opens; pick QA_Supplier_Reg and press Enter; if 'How would you like to create your purchase bill?' appears click 'Start Manual Entry'", async () => {
      await os.home(app);
      await app.press('Alt+p', { note: 'New Purchase Bill (Alt+P)' });
      await app.waitText('Select Party');
      await app.sleep(1.5);
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party ${SUPPLIER}` });
    });

    await test.step('4. Invoice No. QA-G28, Enter, Enter', async () => {
      await app.fill('input[id^="txtentryNo"]', os.freshName('QA-G28'), { note: 'Invoice No. (QA-G28 + run time)' });
      await app.press('Enter', { target: 'input[id^="txtentryNo"]' });
      await app.sleep(1.5);
      await app.press('Enter', { note: 'Invoice Date: today' });
      await app.sleep(2);
    });

    await test.step('5-6. Row 1: QA_GRBI_SugarLoose, M.R.P 50, Qty 2.5, Enter; read Qty. Row 2: QA_GRBI_Soap100, M.R.P 30, Qty 2.5, Enter; read Qty', async () => {
      const s = await decimalLine(app, 0, sugar, 50);
      const p = await decimalLine(app, 1, soap, 30);
      if (!app.failed) check('Purchase bill', s, p);
    });

    await test.step('7. Close with Esc + Yes', async () => {
      await closeBill(app);
    });

    await test.step('8. Press Alt+N and repeat rows 1-2 on the sale bill (read only the Qty value)', async () => {
      await os.newSaleBill(app);
      await os.pickParty(app, PARTY);
      await app.assertValue('[formcontrolname="ledgerName"]', PARTY, { note: `Party ${PARTY}` });
      await app.sleep(2);
      const s = await decimalLine(app, 0, sugar, null);
      await app.click('xpath=(//div[@row-index="1"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell of line 2' });
      const p = await decimalLine(app, 1, soap, null);
      if (!app.failed) check('Sale bill', s, p);
    });

    await test.step('9. Close with Esc + Yes', async () => {
      await closeBill(app);
      if (!app.failed) expect(test.info().errors, 'decimal Qty only for Unit in Decimal = Yes, the same on purchase and sale bill').toHaveLength(0);
    });
  } finally {
    await app.cleanup(async () => {
      await closeBill(app);
    });
  }
});
