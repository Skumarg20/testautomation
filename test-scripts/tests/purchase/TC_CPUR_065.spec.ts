// TC_CPUR_065: Landed cost - freight apportioned by value adds to item cost (goods 13,000 + 3,000 charges)   (P2)
// Source: backend/config/case_details.json = the reviewer's 'Validated Manual Test Steps' (Ashutosh Solanki sheet,
// tab 15-12-2026, verdict 'Review - usable', no gaps). Steps below word for word.
// Written 17-Dec-2026 (the 16-Dec conversion skipped it: Appor. Method on the shared Freight ledger).
// Company: QA Billing General (the sheet's company; it carries no GST, so the bill value is goods + charges).
// Setting: 'Track additional cost of purchase' = Yes (CR 4501) - app.ensureSetting, put back by the fixture.
// Master data the script makes itself (ensure = only when absent):
//   - items QA_LC_Item_A / QA_LC_Item_B (sheet 'Item A' / 'Item B');
//   - expense ledgers QA_LC_Freight_Inward / QA_LC_Purchase_Tax_Paid (Direct Expenses, Cost Apportionment = Apportion by
//     Value) in place of the default ledgers (see TAX_PAID below).
// QUESTION (sheet): expected 1 says 'Bill value 15,000.00 (goods 13,000 + 1,000 + 2,000)'; those numbers add up to
// 16,000.00 (the title also says 13,000 + 3,000), so the script checks 16,000.00.
// Check: Stock Summary value of each item rises by the landed value (before / after, so earlier stock does not matter).
// KB: backend/knowledge/purchase.yaml (landing cost rule: expense rows on ledgers with Cost Apportionment 3 = by value are
// moved into item cost). Destructive: saves one purchase bill and deletes it in clean-up.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const COMPANY = 'QA Billing General';
const SUPPLIER = 'QA_Supplier';
const ITEM_A = 'QA_LC_Item_A';
const ITEM_B = 'QA_LC_Item_B';
// The sheet's ledgers 'Purchase Tax Paid' / 'Freight - Inward' are default ledgers: live 17-Dec-2026 their 'Cost
// apportionment method' is disabled on Modify Party and 'Purchase Tax Paid' is under Purchase Accounts (not Direct
// Expenses). The script makes its own expense ledgers of the same role (sheet precondition 3: Direct Expenses, Appor.
// Method = Value).
const TAX_PAID = 'QA_LC_Purchase_Tax_Paid';
const FREIGHT = 'QA_LC_Freight_Inward';
const BY_VALUE = /value/i;

const ledgerRow = (l: string) => `xpath=(//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${l}"]])[1]`;

/** Ledger Master: expense ledger `name` under Direct Expenses with 'Cost apportionment method in purchase invoice'
 *  (#ddlCostApportionment) = Apportion by Value. Created when absent; an existing one is set to by Value when it is not. */
async function ensureExpenseLedger(app: App, name: string): Promise<void> {
  await pur.openLedgerList(app, name);
  const there = await app.page.locator(ledgerRow(name)).count();
  if (there) {
    await app.click(`${ledgerRow(name)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit (F3) ${name}` });
  } else {
    await app.note(`TEST DATA: expense ledger ${name} is missing: creating it (Direct Expenses, apportion by Value)`);
    await app.press('F2', { note: 'Create (F2)' });
    await app.waitText('Create Party');
    await app.sleep(3);
    await app.fill('#txtlegername', name, { note: `Ledger Name ${name}` });
    await app.click('#drpAccountGroup', { note: 'Account Group' });
    await app.press('Control+a');
    for (const k of 'Direct Exp') await app.press(k);
    await app.sleep(2.5);
    await app.click('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="Direct Expenses"]', { note: 'Account Group Direct Expenses' });
    await app.sleep(2);
  }
  await app.sleep(3);
  await app.assertVisible('#ddlCostApportionment', { note: "'Cost apportionment method in purchase invoice'" });
  const info = await app.page.locator('#ddlCostApportionment').first().evaluate((s) => {
    const el = s as HTMLSelectElement;
    return { cur: el.options[el.selectedIndex]?.text.trim() || '', opts: [...el.options].map((o) => o.text.trim()), disabled: el.disabled };
  });
  const label = info.opts.find((o) => BY_VALUE.test(o)) || '';
  await app.note(`${name}: Cost Apportionment '${info.cur}' (disabled: ${info.disabled}); options ${JSON.stringify(info.opts)}`);
  expect(label, `${name}: an 'Apportion by Value' option is offered`).not.toBe('');
  if (label !== info.cur || !there) {
    await app.select('#ddlCostApportionment', label, { note: `Cost Apportionment = ${label}` });
    await app.press('F10', { note: 'F10 Save / Update' });
    await app.sleep(3);
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'Confirm (when asked)' });
    await app.sleep(2);
  }
  await pur.home(app);
}

/** Stock Summary (Report > Stock Summary, route /report/stocksummary/sm-default) with F11 Valuation: closing qty and
 *  value of `item` (0 when not listed). */
async function stockValue(app: App, item: string): Promise<{ qty: number; value: number }> {
  await pur.home(app);
  await app.goto('/report/stocksummary/sm-default');
  await app.sleep(4);
  // live 17-Dec-2026: the report first asks 'Select Company'; the items made by ensureItem are of company 'Others'
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { optional: true, insideModal: true, ifText: 'Select Company', note: 'Select Company: Others' });
  await app.press('Enter', { optional: true, ifText: 'Select Company', note: 'Enter' });
  await app.waitText('Stock Summary');
  await app.sleep(4);
  await app.press('F11', { note: 'F11 Valuation' });
  await app.sleep(5);
  await app.fill('#SearchBox >> visible=true', item, { optional: true, note: `Search ${item}` });
  await app.sleep(3);
  const got = await app.page.evaluate((name) => {
    const vis = (e: Element) => (e as HTMLElement).getClientRects().length > 0 && !e.closest('ngb-modal-window');
    const cellOf = (c: Element) => [c.getAttribute('col-id') || '', ((c as HTMLElement).innerText || '').trim()];
    const nameCell = ([...document.querySelectorAll('.ag-row [col-id]')] as HTMLElement[]).find((c) => vis(c) && (c.innerText || '').trim() === name);
    const root = nameCell?.closest('.ag-root');
    const heads = root ? ([...root.querySelectorAll('.ag-header-cell')] as HTMLElement[]).map((h) => [h.getAttribute('col-id') || '', (h.innerText || '').trim()]) : [];
    if (!nameCell || !root) return { heads, cells: null as null | string[][] };
    const idx = nameCell.closest('.ag-row')!.getAttribute('row-index');
    const cells = [...root.querySelectorAll(`.ag-row[row-index="${idx}"] [col-id]`)].map(cellOf);
    return { heads, cells };
  }, item);
  await app.note(`Stock Summary ${item}: ${JSON.stringify(got.cells)} heads ${JSON.stringify(got.heads)}`);
  if (!got.cells) return { qty: 0, value: 0 };
  const head = (re: RegExp) => got.heads.filter(([, t]) => re.test(t)).map(([c]) => c);
  const cell = (ids: string[]) => { const c = got.cells!.filter(([id]) => ids.includes(id)).pop(); return c ? os.num(c[1]) : 0; };
  return { qty: cell(head(/closing qty|qty|quantity/i)), value: cell(head(/value|amount/i)) };
}

test('Landed cost - freight apportioned by value adds to item cost (goods 13,000 + 3,000 charges)',
  { tag: ['@TC_CPUR_065', '@p2', '@purchase', '@landed-cost'] }, async ({ app }) => {
  test.setTimeout(20 * 60_000);
  app.meta({ id: 'TC_CPUR_065', createsData: true });
  const inv = os.freshName('P065').replace('_', '-');
  let a0 = { qty: 0, value: 0 };
  let b0 = { qty: 0, value: 0 };
  let saved = false;

  try {
    await test.step('1. Log in and open the QA company', async () => {
      await app.useCompany(COMPANY);
      // CR 4501 'Track additional cost of purchase' has no label on the Control Room screen (backend/config/cr_api_map.json:
      // select#ddl4501 is row '148'); it is set by that row name and put back by the fixture
      await app.ensureSetting('148 = Yes', { note: "Track additional cost of purchase (CR 4501, select#ddl4501) = Yes" });
      await td.ensureItem(app, ITEM_A);
      await td.ensureItem(app, ITEM_B);
      for (const l of [FREIGHT, TAX_PAID]) await ensureExpenseLedger(app, l);
      a0 = await stockValue(app, ITEM_A);
      b0 = await stockValue(app, ITEM_B);
      await app.note(`Before: ${ITEM_A} ${JSON.stringify(a0)}, ${ITEM_B} ${JSON.stringify(b0)}`);
    });

    await test.step('2. Press Alt+P (or Purchase > Bill, then Create / F2) to open a new Purchase Bill', async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step('3. In the Select Party list type QA_Supplier in the search box and press Enter', async () => {
      await td.pickOrCreateSupplier(app, SUPPLIER);
    });

    await test.step("4. In 'How would you like to create your purchase bill?' click 'Start Manual Entry'", async () => {
      // pickParty clicks 'Start Manual Entry' when the window shows
      await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER);
    });

    await test.step('5. In Invoice No. type a new supplier invoice no. (e.g. QA-2411-01) and press Enter; press Enter again to keep Invoice Date = today', async () => {
      await pur.billHeader(app, inv);
    });

    await test.step('6. Line 1: Item A, Qty 100, Rate 50 (5,000)', async () => {
      await pur.itemLine(app, 0, ITEM_A, 100, 0, 50);
    });

    await test.step('7. Line 2: Item B, Qty 400, Rate 20 (8,000)', async () => {
      await pur.itemLine(app, 1, ITEM_B, 400, 0, 20);
      await app.assertVisible(pur.invoiceValue('13,000.00'), { note: 'Goods 5,000 + 8,000 = 13,000.00' });
    });

    await test.step('8. Press Tab to Additional Details: Purchase Tax Paid 1,000; Freight - Inward 2,000', async () => {
      await app.press('Tab', { note: 'Tab: Additional Details' });
      await app.sleep(1.5);
      await pur.additionalLedger(app, 2, TAX_PAID, { amount: 1000 });
      await pur.additionalLedger(app, 3, FREIGHT, { amount: 2000 });
      await app.screenshot('TC_CPUR_065_charges');
      await app.assertVisible(pur.invoiceValue('16,000.00'), { note: 'Bill value 13,000 + 1,000 + 2,000' });
    });

    await test.step('9. Press F10 (or End) to save and press Enter on the Bill Value confirmation', async () => {
      await pur.savePurchaseBill(app);
    });

    await test.step("10. In the 'Bill Adjustment' window click Save (amount goes to New Ref); click Proceed if asked", async () => {
      // savePurchaseBill answers Bill Adjustment (Save) and Proceed when they come
      await app.assertText('Purchase Bill saved successfully');
      saved = true;
      await pur.leaveBill(app);
      await pur.findBill(app, inv);
      await app.screenshot('TC_CPUR_065_list');
    });

    await test.step('11. Open Report > Stock Summary (Valuation) and look at Item A and Item B', async () => {
      const a1 = await stockValue(app, ITEM_A);
      const b1 = await stockValue(app, ITEM_B);
      await app.screenshot('TC_CPUR_065_stock_summary');
      const r2 = (n: number) => Math.round(n * 100) / 100;
      expect(a1.qty - a0.qty, `${ITEM_A}: stock +100`).toBe(100);
      expect(b1.qty - b0.qty, `${ITEM_B}: stock +400`).toBe(400);
      expect(Math.abs(r2(a1.value - a0.value) - 6153.85), `${ITEM_A} value = 5,000 + 3,000 x 5,000 / 13,000 = 6,153.85 (got ${r2(a1.value - a0.value)})`).toBeLessThanOrEqual(0.05);
      expect(Math.abs(r2(b1.value - b0.value) - 9846.15), `${ITEM_B} value = 8,000 + 3,000 x 8,000 / 13,000 = 9,846.15 (got ${r2(b1.value - b0.value)})`).toBeLessThanOrEqual(0.05);
    });
  } finally {
    await app.cleanup(async () => {
      if (saved) await pur.deleteBill(app, inv); else await pur.leaveBill(app);
    });
  }
});
