// TC_SALE_099: Sale promotion removal
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-134 (Ajay row 134)
//   - Group: Discount and scheme
//   - Manual steps: Apply scheme → remove/rechange item
//   - Needs: any trade
//   - Settings: Sales Promotions = Yes (the steps set it; it was No)
//   - Data: scheme QA_Scheme_GST5 (QA_Item_GST5 >= 5 PCS: 10% discount, 01-04-2026 to 31-03-2027)
// Expected:
//   - Qty 6 applies the scheme (Disc 1 10%, invoice 270.00)
//   - Changing the qty below the scheme (2) removes the discount (invoice 100.00)
//   - Back to qty 5 the scheme is recalculated (Disc 1 10%, invoice 225.00)
// Destructive: yes
// spec-hash: fe0187de1e5328e3
import { test, expect } from '../../lib/fixtures';

test('Sale promotion removal → in QA Pharma Distribution → set Sales Promotions = Yes → open Sale Bill → Qty 6 applies the scheme (Disc 1 10%, invoice 270.00)', { tag: ['@TC_SALE_099', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_099', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Sales Promotions = Yes'] });
  // Precondition: Sales Promotions = Yes
  await app.ensureSetting('Sales Promotions = Yes', { optionalEnv: true });
  await app.setSetting('Sales Promotions = Yes');
  await app.openScreen('sale_bill');
  await app.sleep(3);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type the item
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
  // Take the item
  await app.press('Enter');
  await app.waitText('Closing Qty.');
  // Batch QAB5
  await app.press('Enter', { note: 'Batch QAB5' });
  await app.sleep(1.5);
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  // Quantity 6 (scheme: 10% from 5 pcs)
  await app.press('6');
  await app.press('Enter');
  await app.sleep(2.5);
  // Scheme applied: Disc 1 = 10%
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1" and contains(.,"10.00")]');
  // 10% of 300 = 30.00
  await app.assertVisible('xpath=//li[contains(.,"Item Disc. 1") and contains(.,"30.00")]');
  // Invoice Value 270.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"270.00")]');
  await app.screenshot('TC_SALE_099_applied');
  // Quantity of the line
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  await app.sleep(1);
  await app.press('Control+A');
  // Quantity 2
  await app.press('2');
  await app.press('Enter');
  await app.sleep(2);
  // Qty 2 is below the scheme: discount removed
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1" and contains(.,"0.00")]');
  // No item discount any more
  await app.assertNotVisible('xpath=//li[contains(.,"Item Disc. 1")]');
  // Invoice Value 100.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"100.00")]');
  await app.screenshot('TC_SALE_099_removed');
  // Quantity of the line
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  await app.sleep(1);
  await app.press('Control+A');
  // Quantity 5
  await app.press('5');
  await app.press('Enter');
  await app.sleep(2);
  // Back to 5: scheme recalculated
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1" and contains(.,"10.00")]');
  // Invoice Value 225.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"225.00")]');
  await app.screenshot('TC_SALE_099');
  await app.sleep(1);
  // End the grid cell edit
  await app.press('Escape');
  await app.sleep(1.5);
  await app.sleep(1);
  // Close button of the bill
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { insideModal: true });
  await app.sleep(1.5);
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
});
