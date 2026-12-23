// TC_CPUR_124: Delete a bill made from a challan offers 'Re-Convert into Challan' or 'Delete Bill & Challan'   (P1)
// Source: test-cases/trades/common_purchase_stock.yaml (old AI robot steps, never run: read for the menu path only) +
//   backend/config/case_details.json (the sheet steps below, word for word, and the expected results).
//   Code: newmarg-webangular20 loadchallandeleteprocess.component.ts:56-94 (option 1 'Re-Convert into Challan',
//   option 2 'Delete Bill & Challan').
// Rewritten 16-Dec-2026 on the live Pending Challans flow of purchase/TC_PUR_027 and the bill list delete of
//   om.deletePurchaseBill (live 14-Dec-2026).
// Test data the script makes itself: two challans of QA_Supplier (QA_Item_GST12 Qty 10, Rate 100) and two purchase bills
//   QA-PB-<run>A / B, each made from one of them. The case deletes both bills; the clean-up deletes the re-converted
//   challan (and anything left after a failure).
// Data notes: company QA GST Billing General (os.COMPANY). Stock: Item List 'Opening' (live TC_PUR_063).
// Destructive: creates and deletes challans and bills, only in the QA company.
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

/** A purchase bill `inv` of QA_Supplier made from challan `no` (Alt+P, pending window, Pending Challan Item, F10 Save). */
async function billFromChallan(app: App, inv: string, no: string): Promise<void> {
  await newBill(app);
  await invoiceHeader(app, inv);
  await pendingWindow(app, 8000);
  await tickChallan(app, no);
  await saveChallanItems(app);
  await invoiceFilled(app, inv);
  await pur.savePurchaseBill(app);
  await app.assertText('Purchase Bill saved successfully!');
  await pur.leaveBill(app);
}

/** Purchase Bill list: select the bill `inv`, Delete; returns the text of the delete window that comes. */
async function deleteFromBillList(app: App, inv: string): Promise<string> {
  await pur.purchaseBillList(app);
  await app.fill('#SearchBox >> visible=true', inv, { optional: true, note: `Search ${inv}` });
  await app.sleep(2.5);
  const row = pur.listRow(inv, 'partyBillNo');
  await app.click(`xpath=${row}//div[@col-id="tmp_LedgerName"]`, { note: `Select bill ${inv}` });
  await app.sleep(1);
  await app.click(`xpath=${row}//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { note: 'Row menu (three dots)' });
  await app.sleep(1.5);
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { note: 'Delete' });
  await app.sleep(3);
  const w = (await om.windowsText(app)).replace(/\s+/g, ' ');
  await app.note(`Delete window of ${inv}: ${w.slice(0, 400) || '(none)'}`);
  return w;
}

/** The open delete window of a challan-based bill: choose `option`, then confirm (Yes / Ok / Proceed) until it closes. */
async function chooseAndConfirm(app: App, option: string): Promise<string> {
  const toasts = os.watchToasts(app);
  // TODO live: loadchallandeleteprocess.component offers the two options; taken by their text (radio / button)
  await app.clickText(option, { exact: false, insideModal: true, note: `Choose '${option}'` });
  await app.sleep(1.5);
  const asked: string[] = [];
  for (let i = 0; i < 4 && !app.failed; i++) {
    if (!(await app.page.locator('ngb-modal-window').count())) break;
    asked.push((await om.windowsText(app)).replace(/\s+/g, ' ').slice(0, 160));
    await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Yes" or normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Proceed" or normalize-space()="Delete"]', { insideModal: true, note: 'Confirm' });
    await app.sleep(2.5);
  }
  await app.sleep(2);
  const said = await toasts();
  await app.note(`'${option}': questions ${JSON.stringify(asked)}; toasts: ${said || '(none)'}`);
  return said;
}

/** In the open list: is a row showing `no` there (after searching it)? */
async function listed(app: App, no: string, col = ''): Promise<boolean> {
  await app.fill('#SearchBox >> visible=true', no, { optional: true, note: `Search ${no}` });
  await app.sleep(2.5);
  return (await app.page.locator(`xpath=${pur.listRow(no, col)}`).count().catch(() => 0)) > 0;
}
// ---------------------------------------------------------------- end of local helpers

test("Delete a bill made from a challan offers 'Re-Convert into Challan' or 'Delete Bill & Challan' → bill A: Re-Convert → bill gone, challan pending again, stock unchanged → bill B: Delete Bill & Challan → both gone, stock -10",
  { tag: ['@TC_CPUR_124', '@p1', '@purchase', '@challan'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_124', createsData: true });
  const run = os.freshName('x').slice(4);                    // HHmmss
  const invA = `QA-PB-${run}A`;
  const invB = `QA-PB-${run}B`;
  let noA = '';
  let noB = '';
  const billsLeft = new Set<string>();
  let stock0 = 0;

  try {
    await test.step('Preconditions: two purchase bills of QA_Supplier, each made from a purchase challan (QA_Item_GST12 qty 10); note the item stock', async () => {
      await app.useCompany(os.COMPANY);
      await td.ensureItem(app, ITEM);
      noA = await createChallan(app, `PC124A-${run}`, [[ITEM, 10, 100]]);
      noB = await createChallan(app, `PC124B-${run}`, [[ITEM, 10, 100]]);
      if (!app.failed) expect(noA && noB && noA !== noB, 'two challans with their own numbers').toBeTruthy();
      await billFromChallan(app, invA, noA);
      if (!app.failed) billsLeft.add(invA);
      await billFromChallan(app, invB, noB);
      if (!app.failed) billsLeft.add(invB);
      stock0 = await stockOf(app, ITEM, `Stock of ${ITEM} with both bills`);
    });

    await test.step('1. Open Purchase > Bill; the purchase bill list opens', async () => {
      await pur.purchaseBillList(app);
    });

    let w1 = '';
    await test.step('2. Select the first challan-based bill and click Delete', async () => {
      w1 = await deleteFromBillList(app, invA);
      await app.screenshot('TC_CPUR_124_delete_window');
      if (!app.failed) {
        expect(w1, "the delete window offers 'Re-Convert into Challan'").toMatch(/Re-?Convert into Challan/i);
        expect(w1, "the delete window offers 'Delete Bill & Challan'").toMatch(/Delete Bill\s*&\s*Challan/i);
      }
    });

    await test.step("3. In the delete window choose 'Re-Convert into Challan' and confirm Yes", async () => {
      await chooseAndConfirm(app, 'Re-Convert into Challan');
      await pur.purchaseBillList(app);
      const still = await listed(app, invA, 'partyBillNo');
      if (!app.failed) expect(still, 'Re-Convert into Challan: the bill is deleted').toBe(false);
      if (!still && !app.failed) billsLeft.delete(invA);
    });

    await test.step('4. Open Purchase > Challan and look for the challan; read the stock', async () => {
      await challanList(app);
      const back = await listed(app, noA);
      await app.screenshot('TC_CPUR_124_reconverted');
      // pending again: a new bill of QA_Supplier offers it in the pending window
      await newBill(app);
      await invoiceHeader(app, `QA-PB-${run}C`);
      const w = await pendingWindow(app, 8000);
      await pur.leaveBill(app);
      const s = await stockOf(app, ITEM, `Stock of ${ITEM} after the re-convert`);
      if (!app.failed) {
        expect(back, `challan ${noA} is back in the Purchase Challan List`).toBe(true);
        expect(w, `challan ${noA} is back as pending (offered in the pending window)`).toContain(noA);
        expect(s, 'Re-Convert into Challan: stock unchanged').toBe(stock0);
      }
    });

    await test.step('5. Back in the purchase bill list select the second challan-based bill and click Delete', async () => {
      const w = await deleteFromBillList(app, invB);
      if (!app.failed) expect(w, "the delete window offers 'Delete Bill & Challan'").toMatch(/Delete Bill\s*&\s*Challan/i);
    });

    await test.step("6. Choose 'Delete Bill & Challan' and confirm", async () => {
      await chooseAndConfirm(app, 'Delete Bill & Challan');
    });

    await test.step('7. Look at the bill list, the challan list and the stock', async () => {
      await pur.purchaseBillList(app);
      const billThere = await listed(app, invB, 'partyBillNo');
      if (!billThere && !app.failed) billsLeft.delete(invB);
      await challanList(app);
      const challanThere = await listed(app, noB);
      const s = await stockOf(app, ITEM, `Stock of ${ITEM} after Delete Bill & Challan`);
      if (!app.failed) {
        expect(billThere, 'Delete Bill & Challan: the bill is gone').toBe(false);
        expect(challanThere, 'Delete Bill & Challan: the challan is gone').toBe(false);
        expect(s, 'Delete Bill & Challan: stock falls by 10').toBe(stock0 - 10);
      }
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      for (const inv of billsLeft) await deleteBillCleanup(app, inv, 'Delete Bill & Challan');
      for (const n of [noA, noB].filter((x) => x)) await deleteChallanCleanup(app, n);
      await os.home(app);
    });
  }
});
