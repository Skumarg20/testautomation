// TC_SALE_163: Modify bill by deleting item
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-022 (Ajay row 22)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: create bill-> modify->delete item
//   - Needs: any trade
// Expected:
//   - item should be updated along with invoice
// Destructive: yes
// spec-hash: 2b1036bc8ac4556a
import { test, expect } from '../../lib/fixtures';

test('Modify bill by deleting item → in QA Computer Hardware → open Sale Bill → pick QA_Party_163 → pick QA_Item_NonGST → pick QA_Item_GST5 → save → item should be updated along with invoice', { tag: ['@TC_SALE_163', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_163', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Computer Hardware');
  await app.openScreen('sale_bill');
  // Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)
  await app.sleep(4, { note: 'Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)' });
  // Closes the opening popups; the bill has a Party field
  await app.expectField('party');
  // Open the party list
  await app.click('[formcontrolname="ledgerName"]', { note: 'Open the party list' });
  await app.waitText('Select Party');
  // Pick QA_Party_163
  await app.clickText('QA_Party_163', { insideModal: true, note: 'Pick QA_Party_163' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_163');
  // Cursor moves to the first Product cell (the item list may open by itself)
  await app.sleep(3);
  // Type QA_Item_NonGST (the item list opens and filters as you type)
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('N');
  await app.press('o');
  await app.press('n');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.sleep(2);
  // Click QA_Item_NonGST in the item list
  await app.clickText('QA_Item_NonGST', { insideModal: true });
  // Pick QA_Item_NonGST
  await app.press('Enter', { note: 'Pick QA_Item_NonGST' });
  // QA_Item_NonGST is on line 1
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_NonGST")]');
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
  // Type QA_Item_GST5 (the item list opens and filters as you type)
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
  await app.press('5');
  await app.sleep(2);
  // Click QA_Item_GST5 in the item list
  await app.clickText('QA_Item_GST5', { insideModal: true });
  // Pick QA_Item_GST5
  await app.press('Enter', { note: 'Pick QA_Item_GST5' });
  // QA_Item_GST5 is on line 2
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
  // Cursor in the Qty cell
  await app.assertVisible('#txt-quantity-1');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  // Cursor in the Rate cell
  await app.assertVisible('#txt-salePurchaseRate-1');
  await app.sleep(1);
  await app.press('Enter');
  // Cursor in the Disc 1 % cell
  await app.assertVisible('#txt-discount1-1');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  // Cursor on the next empty line
  await app.assertVisible('#txt-itemLinkID-2');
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
  // Shortcut Alt+M: Sale Bill List
  await app.press('Alt+m');
  await app.waitText('Invoice List');
  await app.sleep(2);
  // Bill of QA_Party_163 shows 100.00 in the list
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space()="QA_Party_163"]]//div[@col-id="totaliteminvoice" and contains(.,"100.00")]');
  // Edit (pencil) the newest bill of QA_Party_163
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space()="QA_Party_163"]])[last()]//div[@col-id="1"]//button[contains(@class,"edit")]');
  await app.sleep(4);
  // Saved bill opens for modification
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_163');
  // Delete icon of line 2
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="Action"]//button[contains(@class,"del")]');
  await app.waitText('Do you want to delete this Item- QA_Item_GST5');
  await app.clickText('Yes', { insideModal: true });
  await app.sleep(2);
  await app.assertText('Total : 1 Product');
  // Invoice updated to 50.00
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"50.00")]');
  // Save the modified bill
  await app.press('F10');
  await app.waitText('Sale Bill Updated Successfully');
  await app.waitText('Select Format');
  // Close the print window; back to the bill list
  await app.press('Escape');
  await app.waitText('Invoice List');
  await app.sleep(2);
  // Bill of QA_Party_163 shows 50.00 in the list
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space()="QA_Party_163"]]//div[@col-id="totaliteminvoice" and contains(.,"50.00")]');
  await app.screenshot('TC_SALE_163');
});
