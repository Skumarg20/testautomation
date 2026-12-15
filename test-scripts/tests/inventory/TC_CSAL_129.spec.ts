// TC_CSAL_129: A draft bill does not change stock, ledgers or the bill number
// Source YAML: test-cases/trades/common_sale.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: inventory   Priority: p1   Category: CORE
// Tags: trade:all, draft, stock, hand-written, not-run-yet
// Preconditions:
//   - Data: QA_Item1 stock 10; next bill number noted
//   - Manual steps: draft with QA_Item1 qty 3
//   - KB: sales-purchase/03-backend-architecture 2.8 (TempBillHold: no stock, ledger or number effect)
//   - The draft stays in Sale > Draft (no recorded delete step for drafts)
// Expected:
//   - Stock 10, party balance unchanged; next real bill gets the noted number
// Sources: TC_CSAL_128 (Save as draft, "Bill Saved In Draft"), TC_CPUR_154 (item list stock), TC_COTH_176 (ledger balance); sales-purchase/03-backend-architecture 2.8
import { test, expect } from '../../lib/fixtures';

test('Draft bill changes nothing → QA Billing General → read QA_Item_GST12 stock and QA_Party_Debtor balance → new bill (note Bill No.) → QA_Item_GST12 qty 3 → Save as draft → stock and balance unchanged → next new bill gets the same Bill No.', { tag: ['@TC_CSAL_129', '@p1', '@inventory'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_129', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['Sale Bill Draft Required = Yes'] });
  await app.ensureSetting('Sale Bill Draft Required = Yes', { optionalEnv: true });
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
  await app.fill('input[placeholder="Search here.."]', 'QA_Party_Debtor');
  await app.sleep(3);
  // Balance of QA_Party_Debtor
  await app.readValue('xpath=//div[@col-id="0"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_Debtor"]]/@row-index]]', 'bal0', { note: 'Balance of QA_Party_Debtor' });
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Bill No. offered now
  await app.readValue('[formcontrolname="entryNo"]', 'b0');
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('3', { target: '#txt-quantity-0' });
  await app.assertValue('#txt-quantity-0', '3');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  await app.click('xpath=//*[text()="Save as draft"]');
  await app.waitText('Bill Saved In Draft');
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
  // Draft moved no stock
  await app.assertSame('{ctx.stk0}', '{ctx.stk1}');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Ledger list (Alt+L)
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  await app.fill('input[placeholder="Search here.."]', 'QA_Party_Debtor');
  await app.sleep(3);
  // Balance of QA_Party_Debtor
  await app.readValue('xpath=//div[@col-id="0"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_Debtor"]]/@row-index]]', 'bal1', { note: 'Balance of QA_Party_Debtor' });
  // Party balance unchanged
  await app.assertSame('{ctx.bal0}', '{ctx.bal1}');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.readValue('[formcontrolname="entryNo"]', 'b1');
  // The draft took no bill number
  await app.assertSame('{ctx.b0}', '{ctx.b1}');
  await app.screenshot('TC_CSAL_129');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
