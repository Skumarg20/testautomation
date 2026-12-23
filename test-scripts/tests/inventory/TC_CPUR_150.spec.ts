// TC_CPUR_150: Stock Receive adds stock with no accounting entry
// Source YAML: test-cases/trades/common_purchase_stock.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: inventory   Priority: p1   Category: CORE
// Tags: trade:all, stock, positive, hand-written, not-run-yet
// Preconditions:
//   - Settings: Control Room > Stock Recieve = Yes
//   - Data: item stock noted; party ledger balance noted
//   - Manual steps: Purchase > Stock Receive (+) -> Enter in Party Name -> Select Party -> Invoice No. 012345678 -> item qty 5 -> Save
//   - KB: careportal:298381#0 (no accounting effect; posting in inventory only)
//   - Party QA_Supplier_Reg instead of the case party; invoice no. QA-SR{now}; batch QASR1 as in TC_CPUR_153
// Expected:
//   - Item stock rises by 5; party ledger and other ledgers are unchanged
// Sources: TC_CPUR_153 (passed: Stock Receive Alt+U, party, Start Manual Entry, batch line, save), TC_CPUR_154 (passed: item list stock column Opening in QA GST Pharma Distribution), TC_COTH_176 (ledger list balance); careportal:298381
import { test, expect } from '../../lib/fixtures';

test('Stock Receive adds stock only → QA GST Pharma Distribution, Stock Recieve = Yes → read QA_Item_GST12 stock and QA_Supplier_Reg balance → Stock Receive (Alt+U) QA_Item_GST12 qty 5 → save → stock + 5, supplier balance unchanged', { tag: ['@TC_CPUR_150', '@p1', '@inventory'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_150', createsData: true });
  await app.useCompany('QA GST Pharma Distribution');
  await app.ensureSetting('Stock Recieve = Yes');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Item list (Alt+I), narrowed to the item first
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.fill('input#searchItems', 'QA_Item_GST12');
  await app.sleep(3);
  // Stock of QA_Item_GST12 now
  await app.readValue('xpath=//div[@col-id="Opening"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Item_GST12"]]/@row-index]]', 'stk0', { note: 'Stock of QA_Item_GST12' });
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Ledger list (Alt+L)
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  await app.fill('input[placeholder="Search here.."]', 'QA_Supplier_Reg');
  await app.sleep(3);
  // Balance of QA_Supplier_Reg
  await app.readValue('xpath=//div[@col-id="0"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="QA_Supplier_Reg"]]/@row-index]]', 'bal0', { note: 'Balance of QA_Supplier_Reg' });
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Shortcut Alt+U: Stock Receive
  await app.press('Alt+u', { note: 'Shortcut Alt+U: Stock Receive' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier_Reg', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true, note: 'Pick QA_Supplier_Reg' });
  await app.press('Enter');
  await app.sleep(2);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  // Invoice No. (new each run)
  await app.fill('[formcontrolname="entryNo"]', 'QA-SR{now}');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-itemLinkID-0');
  await app.press('Q', { note: 'Type QA_Item_GST12' });
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('#txt-batchLinkID-0');
  await app.press('Q', { note: 'Batch QASR1' });
  await app.press('A');
  await app.press('S');
  await app.press('R');
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Expiry 12/28
  await app.press('1');
  await app.press('2');
  await app.press('2');
  await app.press('8');
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-quantity-0');
  // Qty 5
  await app.press('5');
  await app.press('Enter');
  await app.sleep(1);
  // Free: none
  await app.press('Enter', { target: '#txt-free-0', optional: true });
  await app.sleep(1);
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.press('Control+a');
  // Rate 80
  await app.press('8');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1.5);
  // Batch Details window (MRP / sale rate of the new batch), when it opens
  await app.press('Enter', { ifText: 'Batch Details' });
  await app.press('Enter', { ifText: 'Batch Details' });
  await app.sleep(1.5);
  // Save (F10 goes footer -> save)
  await app.press('F10');
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(1.5);
  await app.press('F10', { unlessText: 'Select Party' });
  await app.sleep(1.5);
  await app.press('F10', { unlessText: 'Select Party' });
  await app.waitText('Select Party', { note: 'Saved: a new Stock Receive opens with its party list' });
  await app.press('Escape');
  await app.sleep(1);
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Item list (Alt+I), narrowed to the item first
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.fill('input#searchItems', 'QA_Item_GST12');
  await app.sleep(3);
  // Stock of QA_Item_GST12 now
  await app.readValue('xpath=//div[@col-id="Opening"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Item_GST12"]]/@row-index]]', 'stk1', { note: 'Stock of QA_Item_GST12' });
  // Stock rose by 5
  await app.assertSame('{ctx.stk0} + 5', '{ctx.stk1}');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Ledger list (Alt+L)
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  await app.fill('input[placeholder="Search here.."]', 'QA_Supplier_Reg');
  await app.sleep(3);
  // Balance of QA_Supplier_Reg
  await app.readValue('xpath=//div[@col-id="0"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="QA_Supplier_Reg"]]/@row-index]]', 'bal1', { note: 'Balance of QA_Supplier_Reg' });
  // No accounting entry: supplier balance unchanged
  await app.assertSame('{ctx.bal0}', '{ctx.bal1}');
  await app.screenshot('TC_CPUR_150');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
