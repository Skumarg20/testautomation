// TC_CPUR_121: Item order in the bill matches the order in the converted challan   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml (draft case, no robot steps) + backend/config/case_details.json
//   (the sheet steps below, word for word, and the expected results). JIRA MBC-7218.
// Test data the script makes itself: the precondition pending challan of QA_Supplier with three lines entered in the
//   order QA_Item_GST12, QA_Item_GST5, QA_Item_GST18 (not alphabetical; Qty 1, Rate 100 each), and the purchase bill
//   QA-PB-<run> made from it. Missing items are created (td.ensureItem). Clean-up deletes the bill with
//   'Delete Bill & Challan' and the challan if it is still there.
// Data notes: company QA GST Billing General (os.COMPANY) as the other challan cases. Pending Challans flow as the live
//   purchase/TC_PUR_027 (passed 20-Nov-2026); bill save / list / reopen as lib/purchaseSteps (live 15-Dec-2026).
// Destructive: creates a challan and a bill and deletes them, only in the QA company.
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
const PENDING = /Pending\s+(Purchase\s+)?Challans?/i;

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

/** Supplier balance in the Ledger Master list, credit positive ('1,120.00 Cr' -> 1120, '... Dr' -> negative). */
async function supplierBalance(app: App): Promise<number> {
  const t = await om.ledgerBalance(app, SUP);
  await app.note(`${SUP} balance: '${t}'`);
  return /Dr/i.test(t) ? -os.num(t) : os.num(t);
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

/** Text of the pending challan window when it is open within `ms`; '' when it does not open. */
async function pendingWindow(app: App, ms: number): Promise<string> {
  for (let t = 0; t <= ms; t += 500) {
    const w = await om.windowsText(app);
    if (PENDING.test(w)) return w;
    await app.page.waitForTimeout(500);
  }
  return '';
}

/** Alt+P new Purchase Bill: 'Select Party' -> QA_Supplier, Enter ('Start Manual Entry' when asked). */
async function newBill(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+p', { note: 'Alt+P: new Purchase Bill' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await td.pickOrCreateSupplier(app, SUP);
}

/** Invoice No. `inv` + Enter, Invoice Date Enter; skipped when the pending window already opened after the party. */
async function invoiceHeader(app: App, inv: string): Promise<void> {
  if (await pendingWindow(app, 2500)) {
    await app.note('The pending challan window opened right after the party: the Invoice No. is typed after it');
    return;
  }
  await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv}` });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter', { note: "Keep today's date" });
  await app.sleep(2);
}

/** The Invoice No. box is filled (after the pending window, when it opened first). */
async function invoiceFilled(app: App, inv: string): Promise<void> {
  if (app.failed || (await app.page.locator('input[id^="txtentryNo"]').first().inputValue().catch(() => '')).trim()) return;
  await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv}` });
  await app.press('Enter');
  await app.sleep(1.5);
}

/** In the pending window: tick challan `no`, Save -> 'Pending Challan Item' (TC_PUR_027, live). */
async function tickChallan(app: App, no: string): Promise<void> {
  await app.click(`xpath=//ngb-modal-window//div[@role="row"][contains(.,"${no}")]//div[@col-id="0"]//span[contains(@class,"ag-selection-checkbox")]`, { insideModal: true, note: `Tick challan ${no}` });
  await app.sleep(1);
  await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save")])[last()]', { insideModal: true, note: 'Save' });
  await app.waitText('Pending Challan Item');
  await app.sleep(1);
}

/** 'Pending Challan Item' window: Save (the items load); an Item Discount % window is answered Enter (TC_PUR_027). */
async function saveChallanItems(app: App): Promise<void> {
  await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save")])[last()]', { insideModal: true, note: "'Pending Challan Item': Save" });
  await app.sleep(3);
  if (/discount/i.test(await om.windowsText(app))) await app.press('Enter', { note: 'Item Discount % window: Enter (0)' });
  await app.sleep(2);
}

/** Lines of the bill grid (outside windows): item, quantity (Qty or Unit-1 cell) and rate. */
async function billLines(app: App): Promise<{ item: string; qty: number; rate: number }[]> {
  const raw = await app.page.evaluate(() => {
    const roots = [...document.querySelectorAll('.ag-root')];
    const by: Record<string, Record<string, string>> = {};
    document.querySelectorAll('.ag-row[row-index]').forEach((r) => {
      if (r.closest('ngb-modal-window')) return;
      const k = `${roots.indexOf(r.closest('.ag-root') as Element)}:${r.getAttribute('row-index')}`;
      by[k] = by[k] || {};
      r.querySelectorAll('[col-id]').forEach((c) => {
        const t = ((c as HTMLElement).innerText || '').trim();
        if (t) by[k][c.getAttribute('col-id')!] = t;
      });
    });
    return Object.entries(by).sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true })).map(([, r]) => r);
  }).catch(() => [] as Record<string, string>[]);
  const rows = raw.filter((r) => r.itemLinkID).map((r) => ({ item: r.itemLinkID, qty: os.num(r.quantity ?? r.unitToEnteredValue), rate: os.num(r.salePurchaseRate) }));
  await app.note(`Bill lines: ${JSON.stringify(rows)}`);
  return rows;
}

/** Purchase Bill list: delete the bill `inv`; a bill made from a challan offers 'Re-Convert into Challan' /
 *  'Delete Bill & Challan': `choice` is taken. Every step optional (clean-up). */
async function deleteBillCleanup(app: App, inv: string, choice: string): Promise<void> {
  await pur.purchaseBillList(app);
  await app.fill('#SearchBox >> visible=true', inv.slice(0, 16), { optional: true, note: `Search ${inv}` });
  await app.sleep(2.5);
  const row = pur.listRow(inv, 'partyBillNo');
  await app.click(`xpath=${row}//div[@col-id="tmp_LedgerName"]`, { optional: true, note: `Focus ${inv}` });
  await app.click(`xpath=${row}//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { optional: true, note: 'Row menu (three dots)' });
  await app.sleep(1.5);
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { optional: true, insideModal: true, note: 'Delete' });
  await app.sleep(2);
  await app.clickText(choice, { optional: true, exact: false, insideModal: true });
  for (let i = 0; i < 3; i++) {
    await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Yes" or normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Proceed" or normalize-space()="Delete"]', { optional: true, insideModal: true, note: 'Confirm' });
    await app.sleep(2);
  }
}

async function deleteChallanCleanup(app: App, no: string): Promise<void> {
  await challanList(app);
  await app.fill('#SearchBox >> visible=true', no, { optional: true, note: `Search ${no}` });
  await app.sleep(2);
  await pur.deleteListRow(app, no);
  await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btnYes" or normalize-space()="Yes" or normalize-space()="OK" or normalize-space()="Ok"]', { optional: true, insideModal: true });
  await app.sleep(2);
}
// ---------------------------------------------------------------- end of local helpers

const ORDER = ['QA_Item_GST12', 'QA_Item_GST5', 'QA_Item_GST18'];

test('Item order in the bill matches the order in the converted challan → challan lines QA_Item_GST12, QA_Item_GST5, QA_Item_GST18 → bill from the challan: same order → saved and reopened: same order',
  { tag: ['@TC_CPUR_121', '@p3', '@purchase', '@challan'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_121', createsData: true });
  const inv = `QA-PB-${os.freshName('x').slice(2)}`;
  let no = '';
  let saved = false;
  const itemsOf = (lines: { item: string }[]) => lines.map((l) => ORDER.find((n) => l.item.includes(n)) ?? l.item);

  try {
    await test.step('Preconditions: QA_Supplier and three items QA_Item_GST12, QA_Item_GST5, QA_Item_GST18; pending purchase challan of QA_Supplier with lines entered in the order QA_Item_GST12, QA_Item_GST5, QA_Item_GST18', async () => {
      await app.useCompany(os.COMPANY);
      for (const it of ORDER) await td.ensureItem(app, it);
      no = await createChallan(app, `PC121-${os.freshName('x').slice(2)}`, ORDER.map((it) => [it, 1, 100] as [string, number, number]));
      if (!app.failed) expect(no, 'the challan has a Challan No.').toBeTruthy();
    });

    await test.step("1. Open Purchase > Bill (+) (shortcut Alt+P); the 'Purchase Bill' window opens with the 'Select Party' list", async () => {
      await os.home(app);
      await app.press('Alt+p', { note: 'Alt+P: new Purchase Bill' });
      await app.waitText('Select Party');
      await app.sleep(2);
    });

    await test.step("2-3. In 'Select Party' pick QA_Supplier and press Enter; if asked 'How would you like to create your purchase bill?' click 'Start Manual Entry'", async () => {
      await td.pickOrCreateSupplier(app, SUP);
    });

    await test.step("4. In Invoice No. type a new number (e.g. QA-PB-<date><time>) and press Enter; keep today's date and press Enter", async () => {
      await invoiceHeader(app, inv);
    });

    await test.step("5. In 'Pending Purchase Challan' tick the challan, Save; in 'Pending Challan Item' click Save", async () => {
      const w = await pendingWindow(app, 8000);
      await app.note(`Pending window: ${w.replace(/\s+/g, ' ').slice(0, 300) || '(none)'}`);
      await tickChallan(app, no);
      await saveChallanItems(app);
      await invoiceFilled(app, inv);
    });

    await test.step('6. Read the item names in the bill grid top to bottom', async () => {
      const got = itemsOf(await billLines(app));
      await app.screenshot('TC_CPUR_121_loaded');
      if (!app.failed) expect(got, 'grid order is QA_Item_GST12, QA_Item_GST5, QA_Item_GST18 - same as the challan').toEqual(ORDER);
    });

    await test.step('7. Save the bill (F10, Save), reopen it and read the order again', async () => {
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill saved successfully!');
      saved = !app.failed;
      await pur.leaveBill(app);
      await pur.findBill(app, inv);
      await pur.openBill(app, inv);
      const got = itemsOf(await billLines(app));
      await app.screenshot('TC_CPUR_121_reopened');
      if (!app.failed) expect(got, 'order stays the same after save and reopen').toEqual(ORDER);
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (saved) await deleteBillCleanup(app, inv, 'Delete Bill & Challan');
      if (no) await deleteChallanCleanup(app, no);
      await os.home(app);
    });
  }
});
