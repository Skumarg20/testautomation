// TC_CPUR_123: 'Load Pending Challan' = Automatic loads all pending challan items without the picker   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml (old AI robot steps, never run: read for the menu path only) +
//   backend/config/case_details.json (the sheet steps below, word for word, and the expected results).
// Rewritten 16-Dec-2026 on the live Pending Challans flow of purchase/TC_PUR_027.
// Test data the script makes itself: a NEW supplier QA_Sup_CPUR123_<run> (created from Select Party, as
//   td.pickOrCreateSupplier) with two pending challans (QA_Item_GST12 Qty 1 and Qty 2, Rate 100), so "items of both
//   challans" are exactly these two lines (the sheet's QA_Supplier has pending challans of other runs). Nothing is saved
//   by the case itself; the two challans are deleted in the clean-up.
// Settings: 'Load Pending Challan' (CR 140: Automatic / Selection / Not Required) is set with app.setSetting, so the test
//   teardown puts back the value it found; step 10 sets Selection as the sheet says.
// Data notes: company QA GST Billing General (os.COMPANY). No amount is checked.
// Destructive: creates and deletes two purchase challans; changes a Control Room setting and puts it back.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

// ---------------------------------------------------------------- local helpers
/** this run's own supplier (made in the first challan's Select Party): no older pending challan of it exists */
const SUP = os.freshName('QA_Sup_CPUR123');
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

test("'Load Pending Challan' = Automatic loads all pending challan items without the picker → two pending challans → Automatic: new bill loads both, no picker → Not Required: no pending window → nothing saved",
  { tag: ['@TC_CPUR_123', '@p2', '@purchase', '@challan', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_123', createsData: true });
  const inv = `QA-PB-${os.freshName('x').slice(2)}`;
  const made: string[] = [];

  try {
    await test.step('Preconditions: QA_Supplier and QA_Item_GST12; two pending purchase challans of the supplier', async () => {
      await app.useCompany(os.COMPANY);
      await td.ensureItem(app, ITEM);
      made.push(await createChallan(app, `PC123A-${os.freshName('x').slice(4)}`, [[ITEM, 1, 100]]));
      made.push(await createChallan(app, `PC123B-${os.freshName('x').slice(4)}`, [[ITEM, 2, 100]]));
      if (!app.failed) expect(made.every((n) => n), 'both challans have a Challan No.').toBe(true);
    });

    await test.step("1. Control Room: search 'Load Pending Challan', set Automatic, Esc, Save, refresh", async () => {
      await app.setSetting('Load Pending Challan = Automatic');
      await os.home(app);
    });

    await test.step("2. Open Purchase > Bill (+) (shortcut Alt+P); the 'Purchase Bill' window opens with the 'Select Party' list", async () => {
      await app.press('Alt+p', { note: 'Alt+P: new Purchase Bill' });
      await app.waitText('Select Party');
      await app.sleep(2);
    });

    await test.step("3-4. In 'Select Party' pick QA_Supplier and press Enter; if asked 'How would you like to create your purchase bill?' click 'Start Manual Entry'", async () => {
      await td.pickOrCreateSupplier(app, SUP);
    });

    await test.step("5. In Invoice No. type a new number (e.g. QA-PB-<date><time>) and press Enter; keep today's date and press Enter", async () => {
      await invoiceHeader(app, inv);
    });

    await test.step('6. Look whether a pending challan window opens', async () => {
      const w = await pendingWindow(app, 6000);
      await app.note(`Pending window: ${w.replace(/\s+/g, ' ').slice(0, 300) || '(none)'}`);
      if (!app.failed) expect(w, 'Automatic: no picker window').toBe('');
    });

    await test.step('7. Read the bill grid', async () => {
      if (/discount/i.test(await om.windowsText(app))) await app.press('Enter', { note: 'Item Discount % window: Enter (0)' });
      const lines = await billLines(app);
      await app.screenshot('TC_CPUR_123_automatic');
      if (!app.failed) {
        expect(lines.length, 'Automatic: the items of both challans load into the bill (2 lines)').toBe(2);
        expect(lines.every((l) => l.item.includes(ITEM)), 'both lines are QA_Item_GST12').toBe(true);
        expect(lines.map((l) => l.qty).sort(), 'quantities 1 and 2 of the two challans').toEqual([1, 2]);
      }
    });

    await test.step('8. Esc and discard', async () => {
      await pur.leaveBill(app);
    });

    await test.step("9. Set 'Load Pending Challan' = Not Required, Save, refresh, repeat the new bill steps", async () => {
      await app.setSetting('Load Pending Challan = Not Required');
      await newBill(app);
      await invoiceHeader(app, `${inv}N`.slice(0, 16));
      const w = await pendingWindow(app, 6000);
      await app.note(`Pending window (Not Required): ${w.replace(/\s+/g, ' ').slice(0, 300) || '(none)'}`);
      await app.screenshot('TC_CPUR_123_not_required');
      if (!app.failed) expect(w, 'Not Required: no pending challan window appears').toBe('');
    });

    await test.step('10. Discard and restore Selection', async () => {
      await pur.leaveBill(app);
      await app.setSetting('Load Pending Challan = Selection');
      // Expected 3: nothing is saved - no bill with this run's Invoice No., both challans still in the challan list
      await pur.purchaseBillList(app);
      await app.fill('#SearchBox >> visible=true', inv, { optional: true, note: `Search ${inv}` });
      await app.sleep(2.5);
      const bills = await app.page.locator(`xpath=${pur.listRow(inv, 'partyBillNo')}`).count().catch(() => 0);
      await challanList(app);
      const listed: boolean[] = [];
      for (const n of made) {
        await app.fill('#SearchBox >> visible=true', n, { optional: true, note: `Search ${n}` });
        await app.sleep(2);
        listed.push((await app.page.locator(`xpath=${pur.listRow(n)}`).count().catch(() => 0)) > 0);
      }
      if (!app.failed) {
        expect(bills, 'nothing is saved: no purchase bill with this run\'s Invoice No.').toBe(0);
        expect(listed, 'nothing is saved: both challans are still in the Purchase Challan List').toEqual([true, true]);
      }
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      for (const n of made.filter((x) => x)) await deleteChallanCleanup(app, n);
      await os.home(app);
    });
  }
});
