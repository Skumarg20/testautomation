// TC_SALE_029: Delete bill stock reversal
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-114 (Ajay row 114)
//   - Group: Stock effect
//   - Manual steps: Create bill → note stock → delete bill
//   - Needs: any trade
//   - Rewritten 2026-11-23: fixed stock figures replaced by read value + the expected change (other tests keep selling/buying the same QA items).
// Expected:
//   - Stock should be restored correctly
// Destructive: yes
// spec-hash: 98892f3a50f1300c
import { test, expect } from '../../lib/fixtures';

test('Delete bill stock reversal → in QA Computer Hardware → open Item → open Sale Bill → save → Stock should be restored correctly', { tag: ['@TC_SALE_029', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_029', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Computer Hardware');
  await app.openScreen('item');
  // Read the stock now (was: QA_Item_GST12 stock is 100; the figure drifts as other tests run)
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="Opening"]', 'stock_0_0', { note: 'Read the stock now (was: QA_Item_GST12 stock is 100; the figure drifts as other tests run)' });
  await app.openScreen('sale_bill');
  // Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)
  await app.sleep(4, { note: 'Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)' });
  // Closes the opening popups; the bill has a Party field
  await app.expectField('party');
  // Open the party list
  await app.click('[formcontrolname="ledgerName"]', { note: 'Open the party list' });
  await app.waitText('Select Party');
  // Pick Cash Account
  await app.clickText('Cash Account', { insideModal: true, note: 'Pick Cash Account' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Cursor moves to the first Product cell (the item list may open by itself)
  await app.sleep(3);
  // Type Q: the item list opens / filters to the QA_ items (alphabetical)
  await app.press('Q');
  await app.sleep(2);
  // Pick QA_Item_GST12
  await app.press('Enter', { note: 'Pick QA_Item_GST12' });
  // QA_Item_GST12 is on line 1
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Cursor in the Qty cell
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+a');
  // Qty 2
  await app.press('2');
  await app.press('Enter');
  await app.press('Enter');
  // Next line
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(normalize-space(.),"QA_Item_GST12")]');
  // Save the bill
  await app.press('F10');
  // Print window after save = bill saved
  await app.waitText('Select Format');
  // Close the print window
  await app.press('Escape');
  // A new empty bill opens with its party list
  await app.sleep(4, { note: 'A new empty bill opens with its party list' });
  // Close the party list of the new bill
  await app.press('Escape');
  await app.sleep(1);
  // Close the empty new bill
  await app.press('Escape');
  await app.sleep(2);
  await app.openScreen('item');
  // Read the stock again (QA_Item_GST12 stock is 98)
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="Opening"]', 'stock_0_1', { note: 'Read the stock again (QA_Item_GST12 stock is 98)' });
  // Stock moved by -2 as the case expects (was: QA_Item_GST12 stock is 98)
  await app.assertSame('{ctx.stock_0_0} - 2', '{ctx.stock_0_1}', { note: 'Stock moved by -2 as the case expects (was: QA_Item_GST12 stock is 98)' });
  // Item list (leaves the side menu open)
  await app.openScreen('item');
  // Side menu: Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle")][.//*[local-name()="title" and text()="Sale"]]');
  // Sale > Bill list
  await app.clickText('Bill');
  await app.waitText('Invoice List');
  // Row menu (three dots) of the Cash Account bill
  await app.click('xpath=//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space()="Cash Account"]]//div[@col-id="1"]//button[3]');
  await app.clickText('Delete');
  await app.waitText('Do you want to delete this Bill');
  await app.clickText('Yes', { insideModal: true });
  await app.waitText('Record Deleted Successfully');
  await app.openScreen('item');
  // Read the stock again (QA_Item_GST12 stock is 100)
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="Opening"]', 'stock_0_2', { note: 'Read the stock again (QA_Item_GST12 stock is 100)' });
  // Stock moved by +0 as the case expects (was: QA_Item_GST12 stock is 100)
  await app.assertSame('{ctx.stock_0_0} + 0', '{ctx.stock_0_2}', { note: 'Stock moved by +0 as the case expects (was: QA_Item_GST12 stock is 100)' });
  await app.screenshot('TC_SALE_029');
});
