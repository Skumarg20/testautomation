// TC_CPUR_116: Create a purchase challan - stock rises, supplier ledger unchanged   (P1)
// Source: test-cases/trades/common_purchase_stock.yaml (title, priority, old robot steps for the menu path) +
//   backend/config/case_details.json (the sheet steps below, word for word, and the expected results).
// Test data the script makes itself: one purchase challan of QA_Supplier (QA_Item_GST12, Qty 10, Rate 100) whose
//   Challan No. is read from the form; it is deleted in the clean-up.
// Data notes: the amount 1,120.00 needs GST, so the company is QA GST Billing General (os.COMPANY; the GST twin of the
//   sheet's QA Billing General, as purchase/TC_CPUR_061). QA_Supplier must be a registered dealer (GSTIN) for the 12%
//   (td.ensureSupplierGstin, as TC_CPUR_061). Stock is read from the Item List column 'Opening' (live in TC_PUR_063);
//   the ledger balance from the Ledger Master list (om.ledgerBalance, live FE_OS_*).
// Selectors: Purchase menu / save / list row (lib/purchaseSteps.ts, live 11-15 Dec-2026); Purchase Challan List and
//   F2 from the old robot steps. TODO live: the Challan No. box is taken as [formcontrolname="entryNo"] (it is so in
//   the Purchase Return Challan, live TC_PUR_027); when it is empty the script types its own number.
// Destructive: creates and deletes a purchase challan, only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

// ---------------------------------------------------------------- local helpers
const SUP = 'QA_Supplier';
const ITEM = 'QA_Item_GST12';

/** Stock of `item` in the Item List (Alt+I, column 'Opening'), as a number. */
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

/** Purchase > Challan: the 'Purchase Challan List'. */
async function challanList(app: App): Promise<void> {
  await pur.purchaseMenu(app, 'Challan');
  await app.waitText('Purchase Challan List');
  await app.sleep(2);
}

/** In the open list: search `no` and return the whole text of its row (pinned and centre parts); '' when not listed. */
async function listRowText(app: App, no: string): Promise<string> {
  await app.fill('#SearchBox >> visible=true', no, { optional: true, note: `Search ${no}` });
  await app.sleep(2.5);
  return app.page.evaluate((n) => {
    const cell = [...document.querySelectorAll('.ag-row [col-id]')]
      .find((c) => !c.closest('ngb-modal-window') && ((c as HTMLElement).innerText || '').trim() === n);
    if (!cell) return '';
    const idx = cell.closest('.ag-row')!.getAttribute('row-index');
    return [...document.querySelectorAll(`.ag-row[row-index="${idx}"]`)].filter((r) => !r.closest('ngb-modal-window'))
      .map((r) => (r as HTMLElement).innerText || '').join(' | ').replace(/\s+/g, ' ');
  }, no).catch(() => '');
}

/** Today as the lists may show it: dd-mm-yyyy, dd/mm/yyyy or dd-Mon-yyyy. */
function todayRe(): RegExp {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const mon = d.toLocaleString('en-US', { month: 'short' });
  return new RegExp(`${dd}[-/ ](${mm}|${mon})[-/ ]${d.getFullYear()}`, 'i');
}

/** In the open list: row of `no` -> three dots -> Delete -> the questions answered (clean-up: every step optional). */
async function deleteListed(app: App, no: string): Promise<void> {
  await app.fill('#SearchBox >> visible=true', no, { optional: true, note: `Search ${no}` });
  await app.sleep(2);
  await pur.deleteListRow(app, no);
  await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnYes" or normalize-space()="Yes" or normalize-space()="OK" or normalize-space()="Ok"]', { optional: true, insideModal: true, note: 'Answer a second question (when shown)' });
  await app.sleep(2);
}
// ---------------------------------------------------------------- end of local helpers

test('Create a purchase challan - stock rises, supplier ledger unchanged → QA_Supplier, QA_Item_GST12 Qty 10 Rate 100 → listed with today, QA_Supplier, 1,120.00 → stock +10 → supplier balance unchanged',
  { tag: ['@TC_CPUR_116', '@p1', '@purchase', '@challan'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_116', createsData: true });
  const want = `PC116-${os.freshName('x').slice(2)}`;   // used only when the Challan No. box is empty
  let no = '';
  let stockBefore = 0;
  let balanceBefore = '';

  try {
    await test.step('Preconditions: company, registered QA_Supplier, QA_Item_GST12; note the stock of QA_Item_GST12 and QA_Supplier\'s ledger balance', async () => {
      await app.useCompany(os.COMPANY);
      await td.ensureSupplierGstin(app, SUP);
      await td.ensureItem(app, ITEM);
      stockBefore = await stockOf(app, ITEM, `Stock of ${ITEM} before the challan`);
      balanceBefore = await om.ledgerBalance(app, SUP);
      await app.note(`Before: stock ${stockBefore}, ${SUP} balance '${balanceBefore}'`);
    });

    await test.step("1. Open Purchase > Challan; the 'Purchase Challan List' opens; click Create", async () => {
      await challanList(app);
      await app.press('F2', { note: 'Create (F2)' });
      await app.sleep(3);
      await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
    });

    await test.step("2. In the 'Purchase Challan' window select party QA_Supplier, Enter", async () => {
      await app.waitText('Select Party');
      await td.pickOrCreateSupplier(app, SUP);
      await pur.closePendingWindow(app);
      await app.assertValue('[formcontrolname="ledgerName"]', SUP, { note: 'Party is QA_Supplier' });
      if (!app.failed && !(await app.page.locator('[formcontrolname="entryNo"]').first().inputValue().catch(() => '')).trim()) {
        await app.fill('[formcontrolname="entryNo"]', want, { note: `Challan No. ${want} (the box was empty)` });
        await app.press('Enter');
        await app.sleep(1.5);
        await pur.closePendingWindow(app);
      }
      no = await app.readValue('[formcontrolname="entryNo"]', 'challanNo', { note: 'Challan No. of this challan' });
      if (!app.failed) expect(no, 'the challan has a Challan No.').toBeTruthy();
    });

    await test.step('3-4. Press Enter in the item grid and pick QA_Item_GST12; Qty 10, Rate 100, Enter (Esc to skip any extra window)', async () => {
      await pur.itemLine(app, 0, ITEM, 10, 0, 100);
      // 10 x 100 = 1,000 + 12% GST (CGST 60 + SGST 60) = 1,120.00
      await app.assertVisible(pur.invoiceValue('1,120.00'), { note: 'Amount 1,120.00 (10 x 100 + 12%)' });
    });

    await test.step('5. Press F10 and click Save to confirm', async () => {
      await pur.savePurchaseBill(app);
      await pur.leaveBill(app);
    });

    await test.step("6. Look at the 'Purchase Challan List' for the new challan", async () => {
      await challanList(app);
      const row = await listRowText(app, no);
      await app.note(`Challan ${no} in the list: ${row || '(not listed)'}`);
      await app.screenshot('TC_CPUR_116_list');
      if (!app.failed) {
        expect(row, `challan ${no} is in the Purchase Challan List`).not.toBe('');
        expect(row, "the row shows today's date").toMatch(todayRe());
        expect(row, 'the row shows QA_Supplier').toContain(SUP);
        expect(row, 'the row shows amount 1,120.00').toContain('1,120.00');
      }
    });

    await test.step('7. Read the stock of QA_Item_GST12', async () => {
      const after = await stockOf(app, ITEM, `Stock of ${ITEM} after the challan`);
      if (!app.failed) expect(after, 'stock of QA_Item_GST12 is 10 more than noted').toBe(stockBefore + 10);
    });

    await test.step('8. Open the ledger of QA_Supplier for today', async () => {
      const after = await om.ledgerBalance(app, SUP);
      if (!app.failed) expect(after, 'QA_Supplier balance is unchanged: the challan posts nothing to the ledger').toBe(balanceBefore);
    });
  } finally {
    await app.cleanup(async () => {
      if (!no) return;
      await os.home(app);
      await challanList(app);
      await deleteListed(app, no);
      await os.home(app);
    });
  }
});
