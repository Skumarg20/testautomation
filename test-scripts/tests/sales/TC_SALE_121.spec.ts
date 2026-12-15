// TC_SALE_121: Check Lot Rate Calculation, Ensure that it is working fine
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-079 (Sale checklist row 79)
//   - Group: Discount and scheme
//   - Needs: changes tenant settings, xdist group
//   - Setting: Lot Rate Calculation = F7 Key (Control Room, already so)
//   - Setting: Free Quantity Required in Sale = Yes (sale bill Settings panel > Advance Setting #freeQtyConditionOnSale; the Lot Rate window opens only with the Free column on); set in the steps and put back to No
//   - Data: QA_Item_GST12 (sale rate 100)
// Expected:
//   - F7 on the Sale Rate opens the Lot Rate window (Scheme Type Percentage/Rate/Scheme); Rate scheme 10 + 1 on rate 100 gives rate 90.91 and 5 pcs = 454.55
// Destructive: yes
// spec-hash: 4ae301c0a1039f8b
import { test, expect } from '../../lib/fixtures';

test('Check Lot Rate Calculation, Ensure that it is working fine → in QA Billing General → set Lot Rate Calculation = F7 Key → F7 on the Sale Rate opens the Lot Rate window (Scheme Type Percentage…', { tag: ['@TC_SALE_121', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_121', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Lot Rate Calculation = F7 Key', 'Free Quantity Required in Sale = Yes'] });
  // Precondition: Lot Rate Calculation = F7 Key
  await app.ensureSetting('Lot Rate Calculation = F7 Key', { optionalEnv: true });
  // Precondition: Free Quantity Required in Sale = Yes
  await app.ensureSetting('Free Quantity Required in Sale = Yes', { optionalEnv: true });
  await app.ensureSetting('Lot Rate Calculation = F7 Key');
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Sale Bill Setting panel
  await app.click('#aControlRoomSetting');
  await app.sleep(2);
  await app.clickText('Advance Setting', { insideModal: true });
  // Free Quantity Required in Sale = Yes (Lot Rate needs the Free column)
  await app.select('#freeQtyConditionOnSale', 'Yes');
  await app.press('Escape');
  await app.sleep(2);
  // First Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.clickText('QA_Item_GST12', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  // Qty 5
  await app.press('5', { target: '#txt-quantity-0' });
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1);
  // Sale rate 100
  await app.assertValue('#txt-salePurchaseRate-0', '100');
  // F7 on the rate opens Lot Rate
  await app.press('F7', { target: '#txt-salePurchaseRate-0' });
  await app.waitText('Lot Rate');
  await app.sleep(1);
  // Scheme Type Rate
  await app.select('#LOTRateinput', 'Rate');
  await app.press('Control+A', { target: '#LOTRateinput1' });
  await app.press('1', { target: '#LOTRateinput1' });
  await app.sleep(0.3);
  // Lot 10
  await app.press('0', { target: '#LOTRateinput1' });
  await app.sleep(0.3);
  await app.press('Enter', { target: '#LOTRateinput1' });
  await app.sleep(1);
  await app.press('Control+A', { target: '#LOTRateinput2' });
  // + 1 free
  await app.press('1', { target: '#LOTRateinput2' });
  await app.sleep(0.3);
  await app.press('Enter', { target: '#LOTRateinput2' });
  await app.sleep(2);
  // Lot rate = 100 / 11 x 10 = 90.91
  await app.assertValue('#txt-salePurchaseRate-0', '90.91');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(2);
  // Invoice Value = 5 x 90.909 = 454.55
  await app.assertText('454.55');
  await app.screenshot('TC_SALE_121');
  await app.click('#aControlRoomSetting');
  await app.sleep(2);
  await app.clickText('Advance Setting', { insideModal: true });
  // Put Free Quantity Required in Sale back to No
  await app.select('#freeQtyConditionOnSale', 'No');
  await app.press('Escape');
  await app.sleep(2);
  // Close the bill without saving
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
});
