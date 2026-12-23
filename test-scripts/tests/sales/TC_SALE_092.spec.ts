// TC_SALE_092: Bill discount + item discount
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-101 (Ajay row 101)
//   - Group: Discount and scheme
//   - Manual steps: Apply both discounts
//   - Needs: changes tenant settings, xdist group
//   - Setting: Sale Bill Setting > Ask Bill Discount & Item Discount on Billing > Configure: Bill Discount and Item Discount ticked for Sale (done once by hand)
//   - Data: QA_Item_GST12 (S.Rate 100, stock), QA_Party_Debtor
//   - Company is GST Unregistered, so no GST is added
// Expected:
//   - Item discount applies first (200 - 10% = 180), then bill discount on the net amount (180 - 10% = 162): Total Disc. 38.00, Invoice Value 162.00
// spec-hash: bcd40f665bfd2ddc
import { test, expect } from '../../lib/fixtures';

test('Bill discount + item discount → in QA Mobile Trade → go to /dashboard → open Sale Bill → Item discount applies first (200 - 10% = 180), then bill discount on…', { tag: ['@TC_SALE_092', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_092', verifiedOn: '2026-11-18', createsData: false });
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
  // Bill Discount field is on the bill
  await app.assertVisible('[formcontrolname="billDiscountInPercent"]');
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
  // Item discount 10%
  await app.press('Control+a');
  await app.press('1');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Cursor moved to the next line
  await app.assertVisible('#txt-itemLinkID-1');
  // Item discount 10% on the line (Amount column shows Rate x Qty = 200)
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1" and contains(.,"10.00")]');
  // Invoice Value after item discount = 180
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"180.00")]');
  // Bill Discount = 10%
  await app.fill('[formcontrolname="billDiscountInPercent"]', '10');
  await app.press('Tab');
  await app.sleep(2);
  // Total Disc. 38.00 = item 20 + bill 18 (bill discount on the amount after item discount)
  await app.assertVisible('xpath=//span[contains(@class,"rb") and starts-with(normalize-space(.),"Total Disc.") and contains(.,"38.00")]');
  // Invoice Value 180 - 18 = 162
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"162.00")]');
  await app.screenshot('TC_SALE_092');
  // Close without saving
  await app.closeForm();
});
