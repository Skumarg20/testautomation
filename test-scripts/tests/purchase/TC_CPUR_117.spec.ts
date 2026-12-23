// TC_CPUR_117: Modify a purchase challan from the list and save with F10   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (draft case, no robot steps) + backend/config/case_details.json
//   (the sheet steps below, word for word, and the expected results).
// Test data the script makes itself: the precondition challan of QA_Supplier with QA_Item_GST12 Qty 10 Rate 100
//   (made from Purchase > Challan > Create, as TC_CPUR_116); it is deleted in the clean-up.
// Data notes: 784.00 = 7 x 100 + 12% needs GST: company QA GST Billing General (os.COMPANY) and a registered
//   QA_Supplier (td.ensureSupplierGstin), as purchase/TC_CPUR_061. Stock: Item List column 'Opening' (live TC_PUR_063).
// Selectors: open a list row with Enter and the 'Modify' tab as purchase/TC_PUR_038 (live: the opened document shows
//   'Modify'); TODO live: Challan No. box [formcontrolname="entryNo"] (as the return challan, live TC_PUR_027).
// Destructive: creates, modifies and deletes a purchase challan, only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

// ---------------------------------------------------------------- local helpers
const SUP = 'QA_Supplier';
const ITEM = 'QA_Item_GST12';

async function stockOf(app: App, item: string, note: string): Promise<number> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', item, { note: `Search ${item}` });
  await app.sleep(2.5);
  const v = await app.readValue(`xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="${item}"]]//div[@col-id="Opening"]`, 'stock', { note });
  await os.home(app);
  return os.num(v);
}

async function challanList(app: App): Promise<void> {
  await pur.purchaseMenu(app, 'Challan');
  await app.waitText('Purchase Challan List');
  await app.sleep(2);
}

/** Purchase > Challan > Create: QA_Supplier, the lines, F10 + Save. Returns the Challan No. */
async function createChallan(app: App, want: string, lines: [string, number, number][]): Promise<string> {
  await challanList(app);
  await app.press('F2', { note: 'Create (F2)' });
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.waitText('Select Party');
  await td.pickOrCreateSupplier(app, SUP);
  await pur.closePendingWindow(app);
  if (!app.failed && !(await app.page.locator('[formcontrolname="entryNo"]').first().inputValue().catch(() => '')).trim()) {
    await app.fill('[formcontrolname="entryNo"]', want, { note: `Challan No. ${want} (the box was empty)` });
    await app.press('Enter');
    await app.sleep(1.5);
    await pur.closePendingWindow(app);
  }
  const no = await app.readValue('[formcontrolname="entryNo"]', 'challanNo', { note: 'Challan No.' });
  for (let i = 0; i < lines.length; i++) await pur.itemLine(app, i, lines[i][0], lines[i][1], 0, lines[i][2]);
  await pur.savePurchaseBill(app);
  await pur.leaveBill(app);
  return no;
}

/** In the open list: search `no`; how many rows show it. */
async function rowsWith(app: App, no: string): Promise<number> {
  await app.fill('#SearchBox >> visible=true', no, { optional: true, note: `Search ${no}` });
  await app.sleep(2.5);
  return app.page.evaluate((n) => new Set([...document.querySelectorAll('.ag-row [col-id]')]
    .filter((c) => !c.closest('ngb-modal-window') && ((c as HTMLElement).innerText || '').trim() === n)
    .map((c) => c.closest('.ag-row')!.getAttribute('row-index'))).size, no).catch(() => 0);
}

/** In the open list: select the row of `no` and press Enter (pencil when Enter did not open it). */
async function openFromList(app: App, no: string): Promise<void> {
  await app.click(`xpath=${pur.listRow(no)}//div[@col-id="tmp_LedgerName"]`, { note: `Select challan ${no}` });
  await app.sleep(1);
  await app.press('Enter', { note: 'Enter on the challan' });
  await app.sleep(4);
  await app.click(`xpath=${pur.listRow(no)}//button[contains(@class,"edit") or starts-with(@id,"Grideditbtn")]`, { optional: true, unlessText: 'Modify', note: 'Modify icon (when Enter did not open it)' });
  await app.sleep(3);
  await app.assertValue('[formcontrolname="entryNo"]', no, { note: `Challan ${no} is open` });
}

/** Quantity of grid line `row` of the open document (Qty, or the Unit-1 cell of a two-unit item). */
async function lineQty(app: App, row: number): Promise<number | null> {
  const cells = await app.page.evaluate((r) => ([...document.querySelectorAll(`.ag-row[row-index="${r}"] [col-id]`)] as HTMLElement[])
    .filter((e) => !e.closest('ngb-modal-window')).map((e) => [e.getAttribute('col-id') || '', (e.innerText || '').trim()]), row);
  await app.note(`Line ${row + 1} cells: ${cells.map((c) => c.join('=')).join(', ')}`);
  const hit = cells.find(([id, t]) => /^(quantity|unitToEnteredValue)$/.test(id) && t);
  return hit ? os.num(hit[1]) : null;
}

async function deleteListed(app: App, no: string): Promise<void> {
  await app.fill('#SearchBox >> visible=true', no, { optional: true, note: `Search ${no}` });
  await app.sleep(2);
  await pur.deleteListRow(app, no);
  await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnYes" or normalize-space()="Yes" or normalize-space()="OK" or normalize-space()="Ok"]', { optional: true, insideModal: true, note: 'Answer a second question (when shown)' });
  await app.sleep(2);
}
// ---------------------------------------------------------------- end of local helpers

test('Modify a purchase challan from the list and save with F10 → challan QA_Supplier QA_Item_GST12 Qty 10 → Modify → Qty 7 → F10 Save → reopened: Qty 7, 784.00 → stock 3 less → no duplicate challan',
  { tag: ['@TC_CPUR_117', '@p2', '@purchase', '@challan'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_117', createsData: true });
  let no = '';
  let stockBefore = 0;

  try {
    await test.step('Preconditions: a saved purchase challan of QA_Supplier with QA_Item_GST12 qty 10; note the item stock', async () => {
      await app.useCompany(os.COMPANY);
      await td.ensureSupplierGstin(app, SUP);
      await td.ensureItem(app, ITEM);
      no = await createChallan(app, `PC117-${os.freshName('x').slice(2)}`, [[ITEM, 10, 100]]);
      if (!app.failed) expect(no, 'the challan has a Challan No.').toBeTruthy();
      stockBefore = await stockOf(app, ITEM, `Stock of ${ITEM} before the modify`);
    });

    await test.step("1. Open Purchase > Challan; the 'Purchase Challan List' opens", async () => {
      await challanList(app);
    });

    await test.step('2. Select the challan and press Enter (or click its Modify icon)', async () => {
      await app.fill('#SearchBox >> visible=true', no, { optional: true, note: `Search ${no}` });
      await app.sleep(2);
      await openFromList(app, no);
    });

    await test.step("3. Click the 'Modify' tab", async () => {
      await app.clickText('Modify', { note: "'Modify' tab" });
      await app.sleep(2);
    });

    await test.step('4. Change Qty of QA_Item_GST12 from 10 to 7', async () => {
      await app.assertVisible(`xpath=//div[@row-index="0"]//div[contains(.,"${ITEM}")]`, { note: `Line 1 is ${ITEM}` });
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity" or @col-id="unitToEnteredValue"])[1]', { note: 'Qty cell of line 1' });
      await app.sleep(1);
      await pur.cellAt(app, 0, 'quantity', 7);
      await app.assertVisible(pur.invoiceValue('784.00'), { note: 'Amount 784.00 (7 x 100 + 12%)' });
    });

    await test.step('5. Press F10 and click Save to confirm', async () => {
      const toasts = os.watchToasts(app);
      await pur.savePurchaseBill(app);
      await app.note(`Save of the modified challan: ${(await toasts()) || '(no toast read)'}`);
      await pur.leaveBill(app);
    });

    await test.step('6. Reopen the challan from the list and read the qty', async () => {
      await challanList(app);
      const n = await rowsWith(app, no);
      if (!app.failed) expect(n, 'no duplicate challan is created: one row with this Challan No.').toBe(1);
      await openFromList(app, no);
      const q = await lineQty(app, 0);
      await app.assertVisible(pur.invoiceValue('784.00'), { note: 'Reopened challan: amount 784.00 (7 x 100 + 12%)' });
      await app.screenshot('TC_CPUR_117_reopened');
      if (!app.failed) expect(q, 'reopened challan shows Qty 7').toBe(7);
      await pur.leaveBill(app);
    });

    await test.step('7. Read the stock of QA_Item_GST12', async () => {
      const after = await stockOf(app, ITEM, `Stock of ${ITEM} after the modify`);
      if (!app.failed) expect(after, 'stock is 3 less than before the modify').toBe(stockBefore - 3);
    });
  } finally {
    await app.cleanup(async () => {
      if (!no) return;
      await pur.leaveBill(app);
      await challanList(app);
      await deleteListed(app, no);
      await os.home(app);
    });
  }
});
