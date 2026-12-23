// TC_CPUR_125: Partial challan conversion keeps the remaining quantity pending   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (draft case, no robot steps) + backend/config/case_details.json
//   (the sheet steps below, word for word, and the expected results).
// Test data the script makes itself: the precondition pending challan of QA_Supplier, QA_Item_GST12 Qty 10 Rate 100
//   (Purchase > Challan > Create, as TC_CPUR_116) and the bill QA-PB-<run> taking 6 of it. Clean-up deletes the bill
//   ('Delete Bill & Challan') and the challan if it is still there.
// Data notes: company QA GST Billing General (os.COMPANY). 'Load Pending Challan' = Selection is the QA baseline
//   (ensured as an optional precondition). Pending Challans flow as the live purchase/TC_PUR_027.
// TODO live: the quantity cell of the 'Pending Challan Item' window is found by its header ('Qty' / 'Quantity').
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

/** 'Pending Challan Item' window: the col-id of the quantity to load (header 'Qty' / 'Quantity', else the first header
 *  with 'Qty') and its value on the line of `item`. TODO live: the window's column names are not documented. */
async function itemWindowQty(app: App, item: string): Promise<{ col: string; value: number | null; heads: string }> {
  const r = await app.page.evaluate((it) => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop();
    if (!m) return { col: '', value: '', heads: '' };
    const heads = ([...m.querySelectorAll('.ag-header-cell[col-id]')] as HTMLElement[]).map((h) => [h.getAttribute('col-id') || '', (h.innerText || '').trim()]);
    const pick = heads.find(([, t]) => /^(qty|quantity)\.?$/i.test(t)) || heads.find(([, t]) => /qty|quantity/i.test(t) && !/free/i.test(t));
    const col = pick ? pick[0] : '';
    const rows = ([...m.querySelectorAll('.ag-row[row-index]')] as HTMLElement[]);
    const idx = rows.find((x) => (x.innerText || '').includes(it))?.getAttribute('row-index');
    const cell = rows.filter((x) => x.getAttribute('row-index') === idx).map((x) => x.querySelector(`[col-id="${col}"]`) as HTMLElement | null).find((c) => c);
    const inp = cell?.querySelector('input') as HTMLInputElement | null;
    return { col, value: cell ? (inp ? inp.value : (cell.innerText || '')).trim() : '', heads: heads.map((h) => h.join('=')).join(', ') };
  }, item).catch(() => ({ col: '', value: '', heads: '' }));
  await app.note(`'Pending Challan Item' columns: ${r.heads}; quantity column '${r.col}' = '${r.value}'`);
  return { col: r.col, value: r.value === '' ? null : os.num(r.value), heads: r.heads };
}
// ---------------------------------------------------------------- end of local helpers

test("Partial challan conversion keeps the remaining quantity pending → challan QA_Item_GST12 Qty 10 → bill: Pending Challan Item Qty 6 → bill saved with qty 6 → new bill: the challan is still pending with 4",
  { tag: ['@TC_CPUR_125', '@p2', '@purchase', '@challan'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_125', createsData: true });
  const run = os.freshName('x').slice(2);
  const inv = `QA-PB-${run}`;
  let no = '';
  let saved = false;

  try {
    await test.step('Preconditions: Load Pending Challan = Selection; pending purchase challan of QA_Supplier, QA_Item_GST12 qty 10', async () => {
      await app.useCompany(os.COMPANY);
      await app.ensureSetting('Load Pending Challan = Selection', { optionalEnv: true });
      await td.ensureItem(app, ITEM);
      no = await createChallan(app, `PC125-${run}`, [[ITEM, 10, 100]]);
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

    await test.step("5. In 'Pending Purchase Challan' tick the challan, Save", async () => {
      await pendingWindow(app, 8000);
      await tickChallan(app, no);
    });

    await test.step("6. In 'Pending Challan Item' change Qty 10 to 6 and Save", async () => {
      const q = await itemWindowQty(app, ITEM);
      if (!app.failed) {
        expect(q.col, "the 'Pending Challan Item' window has a quantity column").toBeTruthy();
        expect(q.value, 'it offers the challan quantity 10').toBe(10);
      }
      const cell = `xpath=(//ngb-modal-window//div[@role="row"][contains(.,"${ITEM}")]//div[@col-id="${q.col}"])[last()]`;
      await app.dblclick(cell, { insideModal: true, note: 'Qty cell of QA_Item_GST12' });
      await app.sleep(1);
      await app.press('Control+a');
      await app.press('6', { note: 'Qty 6' });
      await app.press('Enter');
      await app.sleep(1);
      const now = await itemWindowQty(app, ITEM);
      if (!app.failed) expect(now.value, 'the window now takes 6').toBe(6);
      await saveChallanItems(app);
      await invoiceFilled(app, inv);
    });

    await test.step('7. Press F10 and Save the bill', async () => {
      const lines = await billLines(app);
      if (!app.failed) {
        expect(lines.length, 'one line loaded').toBe(1);
        expect(lines[0].qty, 'the bill line has qty 6').toBe(6);
      }
      await pur.savePurchaseBill(app);
      await app.assertText('Purchase Bill saved successfully!');
      saved = !app.failed;
      await pur.leaveBill(app);
      // the saved bill keeps qty 6
      await pur.findBill(app, inv);
      await pur.openBill(app, inv);
      const reopened = await billLines(app);
      if (!app.failed) expect(reopened.map((l) => l.qty), 'bill saves with qty 6').toEqual([6]);
      await pur.leaveBill(app);
    });

    await test.step('8. Open Purchase > Bill (+) again with QA_Supplier and a new Invoice No.', async () => {
      await newBill(app);
      await invoiceHeader(app, `${inv}X`.slice(0, 16));
    });

    await test.step('9. Look at the pending challan window and its item qty; Esc without saving', async () => {
      const w = await pendingWindow(app, 8000);
      await app.note(`Pending window: ${w.replace(/\s+/g, ' ').slice(0, 300) || '(none)'}`);
      if (!app.failed) expect(w, `challan ${no} is still offered as pending`).toContain(no);
      await tickChallan(app, no);
      const q = await itemWindowQty(app, ITEM);
      await app.screenshot('TC_CPUR_125_remaining');
      if (!app.failed) expect(q.value, 'the challan item has 4 remaining').toBe(4);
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
