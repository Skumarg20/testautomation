// TC_SALE_067: Change item in saved bill
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-025 (Stock row 26)
//   - Group: Stock effect
//   - Manual steps: Remove Item A, Add Item B
//   - Needs: any trade
//   - Rewritten 2026-11-23: fixed stock figures replaced by read value + the expected change (other tests keep selling/buying the same QA items).
// Expected:
//   - A's stock is restored, B’s is deducted
// Destructive: yes
// spec-hash: d6cbd9cc63209b08
import { test, expect } from '../../lib/fixtures';

test('Change item in saved bill → in QA Computer Hardware → open Sale Bill → pick QA_Party_067 → pick QA_Item_GST12 → save → pick QA_Item_Z067 → A\'s stock is restored, B’s is deducted', { tag: ['@TC_SALE_067', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_067', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Computer Hardware');
  // Shortcut Alt+I: Item List
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Read the stock now (was: A = QA_Item_GST12 stock 100; the figure drifts as other tests run)
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="Opening"]', 'stock_0_0', { note: 'Read the stock now (was: A = QA_Item_GST12 stock 100; the figure drifts as other tests run)' });
  await app.openScreen('sale_bill');
  // Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)
  await app.sleep(4, { note: 'Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)' });
  // Closes the opening popups; the bill has a Party field
  await app.expectField('party');
  // Open the party list
  await app.click('[formcontrolname="ledgerName"]', { note: 'Open the party list' });
  await app.waitText('Select Party');
  // Pick QA_Party_067
  await app.clickText('QA_Party_067', { insideModal: true, note: 'Pick QA_Party_067' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_067');
  // Cursor moves to the first Product cell (the item list may open by itself)
  await app.sleep(3);
  // Type QA_Item_GST12 (the item list opens and filters as you type)
  await app.press('Q');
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
  // Click QA_Item_GST12 in the item list
  await app.clickText('QA_Item_GST12', { insideModal: true });
  // Pick QA_Item_GST12
  await app.press('Enter', { note: 'Pick QA_Item_GST12' });
  // QA_Item_GST12 is on line 1
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Cursor in the Qty cell
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  // Cursor in the Rate cell
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Enter');
  // Cursor in the Disc 1 % cell
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  // Cursor on the next empty line
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(1);
  // Invoice Value 100.00
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"100.00")]');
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
  // Shortcut Alt+I: Item List
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Read the stock again (A deducted by the saved bill: 99)
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="Opening"]', 'stock_0_1', { note: 'Read the stock again (A deducted by the saved bill: 99)' });
  // Stock moved by -1 as the case expects (was: A deducted by the saved bill: 99)
  await app.assertSame('{ctx.stock_0_0} - 1', '{ctx.stock_0_1}', { note: 'Stock moved by -1 as the case expects (was: A deducted by the saved bill: 99)' });
  // Shortcut Alt+M: Sale Bill List
  await app.press('Alt+m');
  await app.waitText('Invoice List');
  await app.sleep(2);
  // Edit (pencil) the newest bill of QA_Party_067
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space()="QA_Party_067"]])[last()]//div[@col-id="1"]//button[contains(@class,"edit")]');
  await app.sleep(4);
  // Saved bill opens for modification
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_067');
  // Delete icon of line 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="Action"]//button[contains(@class,"del")]');
  await app.waitText('Do you want to delete this Item- QA_Item_GST12');
  await app.clickText('Yes', { insideModal: true });
  await app.sleep(2);
  await app.sleep(1);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.assertVisible('#txt-itemLinkID-0');
  await app.sleep(1);
  // Type QA_Item_Z067 (the item list opens and filters as you type)
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('Z');
  await app.press('0');
  await app.press('6');
  await app.press('7');
  await app.sleep(2);
  // Click QA_Item_Z067 in the item list
  await app.clickText('QA_Item_Z067', { insideModal: true });
  // Pick QA_Item_Z067
  await app.press('Enter', { note: 'Pick QA_Item_Z067' });
  // QA_Item_Z067 is on line 1
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_Z067")]');
  // Cursor in the Qty cell
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  // Cursor in the Rate cell
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Enter');
  // Cursor in the Disc 1 % cell
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  // Cursor on the next empty line
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(1);
  // Invoice Value 50.00
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"50.00")]');
  // Save the modified bill
  await app.press('F10');
  await app.waitText('Sale Bill Updated Successfully');
  await app.waitText('Select Format');
  // Close the print window; back to the bill list
  await app.press('Escape');
  await app.waitText('Invoice List');
  await app.sleep(2);
  // Shortcut Alt+I: Item List
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Read the stock again (A's stock restored to 100)
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="Opening"]', 'stock_0_2', { note: 'Read the stock again (A\'s stock restored to 100)' });
  // Stock moved by +0 as the case expects (was: A's stock restored to 100)
  await app.assertSame('{ctx.stock_0_0} + 0', '{ctx.stock_0_2}', { note: 'Stock moved by +0 as the case expects (was: A\'s stock restored to 100)' });
  // B = QA_Item_Z067 deducted (below its purchased 100; 99 after the first run)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_Z067"]]//div[@col-id="Opening" and number(normalize-space())<100]');
  await app.screenshot('TC_SALE_067');
});
