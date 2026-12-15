// TC_SALE_177: Delete last item
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-107 (Ajay row 107)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: Add 3 items → delete last
//   - Needs: any trade
// Expected:
//   - Remaining items and totals should remain correct
// spec-hash: 60ffef8fb198d91c
import { test, expect } from '../../lib/fixtures';

test('Delete last item → in QA Computer Hardware → open Sale Bill → pick QA_Party_Debtor → pick QA_Item_GST5 → pick QA_Item_NonGST → pick QA_Item_Z045 → Remaining items and totals should remain correct', { tag: ['@TC_SALE_177', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_177', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Computer Hardware');
  await app.openScreen('sale_bill');
  // Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)
  await app.sleep(4, { note: 'Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)' });
  // Closes the opening popups; the bill has a Party field
  await app.expectField('party');
  // Open the party list
  await app.click('[formcontrolname="ledgerName"]', { note: 'Open the party list' });
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.clickText('QA_Party_Debtor', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Cursor moves to the first Product cell (the item list may open by itself)
  await app.sleep(3);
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
  // QA_Item_GST5 is on line 1
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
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
  // QA_Item_NonGST is on line 2
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_NonGST")]');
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
  // Type QA_Item_Z045 (the item list opens and filters as you type)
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
  await app.press('4');
  await app.press('5');
  await app.sleep(2);
  // Click QA_Item_Z045 in the item list
  await app.clickText('QA_Item_Z045', { insideModal: true });
  // Pick QA_Item_Z045
  await app.press('Enter', { note: 'Pick QA_Item_Z045' });
  // QA_Item_Z045 is on line 3
  await app.assertVisible('xpath=//div[@row-index="2"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_Z045")]');
  // Cursor in the Qty cell
  await app.assertVisible('#txt-quantity-2');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 2
  await app.press('2');
  await app.press('Enter');
  // Cursor in the Rate cell
  await app.assertVisible('#txt-salePurchaseRate-2');
  await app.sleep(1);
  await app.press('Enter');
  // Cursor in the Disc 1 % cell
  await app.assertVisible('#txt-discount1-2');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  // Cursor on the next empty line
  await app.assertVisible('#txt-itemLinkID-3');
  await app.sleep(1);
  await app.assertText('Total : 3 Product');
  // Invoice Value 200.00
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"200.00")]');
  // Delete icon of line 3
  await app.click('xpath=//div[@row-index="2"]//div[@col-id="Action"]//button[contains(@class,"del")]');
  await app.waitText('Do you want to delete this Item- QA_Item_Z045');
  await app.clickText('Yes', { insideModal: true });
  await app.sleep(2);
  await app.assertText('Total : 2 Product');
  // Last line is gone
  await app.assertNotVisible('xpath=//div[@role="row"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_Z045")]');
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(normalize-space(.),"QA_Item_GST5")]');
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="DisplayAmount" and contains(normalize-space(.),"50.00")]');
  // Invoice Value 100.00 (50 + 50)
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"100.00")]');
  await app.screenshot('TC_SALE_177');
});
