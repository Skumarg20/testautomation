// TC_CPUR_154: Stock Issue (Alt+K) reduces stock and carries no tax
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: inventory   Priority: p1
// Tags: trade:all, stock, gst, passed
// Preconditions:
//   - Settings: Control Room > Stock Issue = Yes
//   - Data: item 12% GST, stock 20
//   - Manual steps: Dashboard -> Alt+K (or Sale > Stock Issue (+)) -> Spacebar in Party Name -> party -> item qty 4 rate 100 -> Save
//   - KB: careportal:297094#0, codekb md sales-purchase/08 B1/B2 (Inclusivecondition false and tax 0 for Stock Issue)
//   - Rewritten 2026-11-23: fixed stock figures replaced by read value + the expected change (other tests keep selling/buying the same QA items).
// Expected:
//   - Stock falls by 4; the issue shows no GST (tax 0) and amount 400.00
// Destructive: yes
// spec-hash: 2f5cd43dbad2792e
import { test, expect } from '../../lib/fixtures';

test('Stock Issue (Alt+K) reduces stock and carries no tax → in QA GST Pharma Distribution → pick QA_Item_GST12 → save → Stock falls by 4; the issue shows no GST (tax 0) and amount 400.00', { tag: ['@TC_CPUR_154', '@p1', '@inventory'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_154', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA GST Pharma Distribution', { preconds: ['Stock Issue = Yes'] });
  // Precondition: Stock Issue = Yes
  await app.ensureSetting('Stock Issue = Yes', { optionalEnv: true, note: 'Precondition: Stock Issue = Yes' });
  await app.press('Alt+H');
  await app.sleep(2);
  // Control Room > Stock Issue = Yes
  await app.assertSetting('Stock Issue = Yes', { note: 'Control Room > Stock Issue = Yes' });
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.fill('input[placeholder="Search here.."]', 'QA_Item_GST12');
  await app.sleep(2.5);
  // Read the stock now (was: Stock before: 123.00; the figure drifts as other tests run)
  await app.readValue('xpath=//div[@col-id="Opening"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Item_GST12"]]/@row-index]]', 'stock_0_0', { note: 'Read the stock now (was: Stock before: 123.00; the figure drifts as other tests run)' });
  // Stock Issue (Alt+K)
  await app.press('Alt+K', { note: 'Stock Issue (Alt+K)' });
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Wait for the cursor to reach the first product cell
  await app.sleep(4);
  // Type QA_Item_GST12 (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_GST12 (opens the item list)' });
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
  await app.sleep(1.5);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take the item
  await app.press('Enter');
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QAB1"]');
  // Take batch QAB1
  await app.press('Enter', { note: 'Take batch QAB1' });
  // Cursor on quantity
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Quantity 4
  await app.press('4');
  await app.press('Enter');
  // Go to the next empty line
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  await app.assertText('Stock Issue');
  // No CGST on a stock issue
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="0.00"]', { note: 'No CGST on a stock issue' });
  // No SGST
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="0.00"]');
  // Amount 4 x 100 = 400.00, no tax
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 400.00"]');
  await app.screenshot('TC_CPUR_154');
  // Save
  await app.press('F10');
  await app.sleep(4);
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Escape');
  await app.sleep(1.5);
  await app.press('Alt+I');
  // Leave the new empty issue
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  await app.waitText('Item List');
  await app.fill('input[placeholder="Search here.."]', 'QA_Item_GST12');
  await app.sleep(2.5);
  // Read the stock again (Stock after: 119.00 (fell by 4))
  await app.readValue('xpath=//div[@col-id="Opening"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Item_GST12"]]/@row-index]]', 'stock_0_1', { note: 'Read the stock again (Stock after: 119.00 (fell by 4))' });
  // Stock moved by -4 as the case expects (was: Stock after: 119.00 (fell by 4))
  await app.assertSame('{ctx.stock_0_0} - 4', '{ctx.stock_0_1}', { note: 'Stock moved by -4 as the case expects (was: Stock after: 119.00 (fell by 4))' });
});
