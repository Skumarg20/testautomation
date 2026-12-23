// TC_CPUR_118: Delete a pending purchase challan reverses its stock   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (old AI robot steps, never run: read for the menu path only) +
//   backend/config/case_details.json (the sheet steps below, word for word, and the expected results).
// Rewritten 16-Dec-2026: the old AI script used QA Billing General and a fixed party row; this one makes its own challan.
// Test data the script makes itself: the precondition challan of QA_Supplier with QA_Item_GST12 Qty 10 Rate 100
//   (Purchase > Challan > Create, as TC_CPUR_116), not converted, nothing sold since; the case itself deletes it.
// Data notes: company QA GST Billing General (os.COMPANY), registered QA_Supplier (td.ensureSupplierGstin) as the other
//   challan cases. Stock: Item List column 'Opening' (live TC_PUR_063).
// Selectors: the row's Delete is taken from a delete icon when the list has one, else the row's three dots > Delete
//   (lib/purchaseSteps.deleteListRow); the questions 'Stock going in negative!' (OK) and 'Do you want to delete ...' (Yes)
//   as om.deletePurchaseBill (live 14-Dec-2026). TODO live: Challan No. box [formcontrolname="entryNo"].
// Destructive: creates and deletes a purchase challan, only in the QA company.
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

/** Answer the delete questions: 'Stock going in negative!' -> OK; 'Do you want to delete ...' / 'Are you sure' -> Yes. */
async function answerDelete(app: App): Promise<string[]> {
  const asked: string[] = [];
  for (let q = 0; q < 4 && !app.failed; q++) {
    const top = app.page.locator('ngb-modal-window').last();
    if (!(await top.waitFor({ state: 'visible', timeout: q ? 4000 : 8000 }).then(() => true, () => false))) break;
    const text = ((await top.innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
    if (/stock going in negative/i.test(text)) {
      await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]', { insideModal: true, note: `OK: ${text.slice(0, 80)}` });
    } else if (/delete|are you sure/i.test(text)) {
      await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnYes" or normalize-space()="Yes"]', { insideModal: true, note: `Yes: ${text.slice(0, 80)}` });
    } else break;
    asked.push(text);
    await app.sleep(2);
  }
  return asked;
}
// ---------------------------------------------------------------- end of local helpers

test('Delete a pending purchase challan reverses its stock → challan QA_Supplier QA_Item_GST12 Qty 10 → Delete icon → Yes → not in the Purchase Challan List → stock 10 less',
  { tag: ['@TC_CPUR_118', '@p2', '@purchase', '@challan'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_118', createsData: true });
  let no = '';
  let deleted = false;
  let stockBefore = 0;

  try {
    await test.step('Preconditions: a pending purchase challan of QA_Supplier with QA_Item_GST12 qty 10, not converted, nothing sold since; note the item stock', async () => {
      await app.useCompany(os.COMPANY);
      await td.ensureSupplierGstin(app, SUP);
      await td.ensureItem(app, ITEM);
      no = await createChallan(app, `PC118-${os.freshName('x').slice(2)}`, [[ITEM, 10, 100]]);
      if (!app.failed) expect(no, 'the challan has a Challan No.').toBeTruthy();
      stockBefore = await stockOf(app, ITEM, `Stock of ${ITEM} before the delete`);
    });

    await test.step("1. Open Purchase > Challan; the 'Purchase Challan List' opens", async () => {
      await challanList(app);
    });

    await test.step('2. Select the challan', async () => {
      const n = await rowsWith(app, no);
      if (!app.failed) expect(n, `challan ${no} is in the list before the delete`).toBe(1);
      await app.click(`xpath=${pur.listRow(no)}//div[@col-id="tmp_LedgerName"]`, { note: `Select challan ${no}` });
      await app.sleep(1);
    });

    await test.step('3. Click the Delete icon of the row', async () => {
      const icon = `xpath=${pur.listRow(no)}//button[contains(@class,"delete") or @title="Delete" or starts-with(@id,"Griddeletebtn")]`;
      if (!app.failed && await app.page.locator(icon).count()) {
        await app.click(icon, { note: 'Delete icon of the row' });
      } else {
        await app.click(`xpath=${pur.listRow(no)}//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { note: 'Row menu (three dots)' });
        await app.sleep(1.5);
        await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { note: 'Delete' });
      }
      await app.sleep(2);
    });

    await test.step('4. In the confirmation click Yes', async () => {
      const toasts = os.watchToasts(app);
      const asked = await answerDelete(app);
      await app.note(`Delete questions: ${asked.join(' / ') || '(none)'}; toasts: ${(await toasts()) || '(none)'}`);
      if (!app.failed) expect(asked.some((t) => /delete|are you sure/i.test(t)), 'a delete confirmation was asked and answered Yes').toBe(true);
      deleted = true;
      await app.sleep(2);
    });

    await test.step('5. Look at the list', async () => {
      await challanList(app);
      const n = await rowsWith(app, no);
      await app.screenshot('TC_CPUR_118_list');
      if (!app.failed) expect(n, 'the challan is no longer in the Purchase Challan List').toBe(0);
    });

    await test.step('6. Read the stock of QA_Item_GST12', async () => {
      const after = await stockOf(app, ITEM, `Stock of ${ITEM} after the delete`);
      if (!app.failed) expect(after, 'stock of QA_Item_GST12 is 10 less than before the delete').toBe(stockBefore - 10);
    });
  } finally {
    await app.cleanup(async () => {
      if (!no || deleted) return;
      await os.home(app);
      await challanList(app);
      await app.fill('#SearchBox >> visible=true', no, { optional: true });
      await pur.deleteListRow(app, no);
      await os.home(app);
    });
  }
});
