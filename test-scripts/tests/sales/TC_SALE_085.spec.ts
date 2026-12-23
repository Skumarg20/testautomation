// TC_SALE_085: Bill discount2
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-017 (Ajay row 17)
//   - Group: Discount and scheme
//   - Manual steps: add item-> apply bill discount 2
//   - Needs: any trade
//   - Setting: Sale Bill Setting > Ask Bill Discount & Item Discount on Billing > Configure: Bill Discount and Bill Discount2 ticked for Sale (done once by hand; not a Control Room row, the runner has no action for these checkboxes)
//   - Data: QA_Item_GST12 (S.Rate 100, stock), QA_Party_Debtor
//   - Company is GST Unregistered, so no GST is added
// Expected:
//   - Invoice Value is reduced by Bill Discount2 %: 200 - 10% = 180.00, Total Disc. 20.00
// spec-hash: 9274fc23abb58976
import { test, expect } from '../../lib/fixtures';

test('Bill discount2 → in QA Mobile Trade → go to /dashboard → open Sale Bill → Invoice Value is reduced by Bill Discount2 %: 200 - 10% = 180.00, Tot…', { tag: ['@TC_SALE_085', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_085', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Mobile Trade');
  // Reload the app on the dashboard (the preferences popup then shows on the first new bill)
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  // New bill opens with the Select Party window (the first-bill 'Set Transaction Preferences' popup no longer shows once a sale bill exists)
  await app.waitText('Select Party', { note: 'New bill opens with the Select Party window (the first-bill \'Set Transaction Preferences\' popup no longer shows once a sale bill exists)' });
  await app.waitText('QA_Party_Debtor');
  // Pick party QA_Party_Debtor in the Select Party window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true, note: 'Pick party QA_Party_Debtor in the Select Party window' });
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Bill Discount2 field is on the bill (Ask Bill Discount & Item Discount on Billing > Bill Discount2 ticked)
  await app.assertVisible('[formcontrolname="billDiscountInPercent2"]');
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST12');
  // Pick QA_Item_GST12 in the Select Item window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST12"]', { insideModal: true, note: 'Pick QA_Item_GST12 in the Select Item window' });
  await app.sleep(1.5);
  // Quantity 2 (typed into the grid cell)
  await app.press('Control+a');
  await app.press('2');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Cursor moved to the next line
  await app.assertVisible('#txt-itemLinkID-1');
  await app.assertText('Total : 1 Product');
  // Before discount: 2 x 100 = 200
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"200.00")]');
  // Bill Discount2 = 10%
  await app.fill('[formcontrolname="billDiscountInPercent2"]', '10');
  await app.press('Tab');
  await app.sleep(2);
  // Total Disc. 20.00 (10% of 200)
  await app.assertVisible('xpath=//span[contains(@class,"rb") and starts-with(normalize-space(.),"Total Disc.") and contains(.,"20.00")]');
  // Invoice Value 200 - 20 = 180
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"180.00")]');
  await app.screenshot('TC_SALE_085');
  // Close without saving
  await app.closeForm();
});
