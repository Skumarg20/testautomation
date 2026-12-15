// TC_SALE_093: Discount after quantity change
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-102 (Ajay row 102)
//   - Group: Discount and scheme
//   - Manual steps: Add discount → change quantity
//   - Needs: any trade
// Expected:
//   - Discount and invoice total should recalculate
// spec-hash: c0e79791af258781
import { test, expect } from '../../lib/fixtures';

test('Discount after quantity change → in QA Computer Hardware → open Sale Bill → pick QA_Party_Debtor → pick QA_Item_GST5 → Discount and invoice total should recalculate', { tag: ['@TC_SALE_093', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_093', verifiedOn: '2026-11-18', createsData: false });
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
  // Qty 2
  await app.press('2');
  await app.press('Enter');
  // Cursor in the Rate cell
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Enter');
  // Cursor in the Disc 1 % cell
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Disc 1 % 10
  await app.press('1');
  await app.press('0');
  // Next line
  await app.press('Enter');
  // Cursor on the next empty line
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(1);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(normalize-space(.),"100.00")]');
  // Total Disc. 10.00
  await app.assertVisible('xpath=//span[contains(normalize-space(.),"Total Disc.") and contains(normalize-space(.),"10.00")]');
  // 2 x 50 less 10% = 90.00
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"90.00")]');
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Change Qty to 4
  await app.press('4');
  await app.press('Enter');
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Enter');
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1" and contains(normalize-space(.),"10.00")]');
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(normalize-space(.),"200.00")]');
  // Total Disc. 20.00
  await app.assertVisible('xpath=//span[contains(normalize-space(.),"Total Disc.") and contains(normalize-space(.),"20.00")]');
  // 4 x 50 less 10% = 180.00
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"180.00")]');
  await app.screenshot('TC_SALE_093');
});
