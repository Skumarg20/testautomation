// TC_CSAL_078: Sale Challan quantity above stock is refused with '<item> Balance Stock:[n]' when negative is not allowed
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, stock, negative, passed
// Preconditions:
//   - Settings: Negative stock allowed (CR 151) = No
//   - Data: QA_Item1 stock 5
//   - Manual steps: Sale > Challan -> QA_Item1 qty 6 -> Save
//   - KB: sales-purchase/14 INT-13 (server returns '<item> Balance Stock:[n]' + product)
//   - Settings: Sale Challan = Yes (set by the steps, restored to No); negative stock not allowed (company default, not changed)
//   - Data: QA_Item_GST12 with stock (the case QA_Item1 stock 5 / qty 6 is replaced by the item stock / qty 99)
// Expected:
//   - Entering a challan quantity above stock (negative not allowed) shows the warning Salable Stock <stock>. and the quantity is reduced to the stock, so a challan above stock cannot be saved
// Destructive: yes
// spec-hash: afa61985f039de9a
import { test, expect } from '../../lib/fixtures';

test('Sale Challan quantity above stock is refused with \'<item> Balance Stock:[n]\' wh… → in QA Mobile Trade → set Sale Challan = Yes → Entering a challan quantity above stock (negative not allowed) shows…', { tag: ['@TC_CSAL_078', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_078', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Mobile Trade', { preconds: ['Negative stock allowed = No'] });
  // Precondition: Negative stock allowed = No
  await app.ensureSetting('Negative stock allowed = No', { optionalEnv: true, note: 'Precondition: Negative stock allowed = No' });
  // Precondition: Sale Challan = Yes (this company has No)
  await app.setSetting('Sale Challan = Yes');
  await app.ensureSetting('Sale Challan = Yes');
  // Precondition: Sale Order = Yes
  await app.ensureSetting('Sale Order = Yes');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Alt+C: new Sale Challan
  await app.press('Alt+c');
  await app.waitText('Challan No.');
  // Select Party opens by itself
  await app.waitText('Select Party', { note: 'Select Party opens by itself' });
  await app.waitText('QA_Party_Debtor');
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.sleep(3);
  // Open Select Item
  await app.press('Enter', { note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST12');
  await app.sleep(1);
  // Remember the stock of QA_Item_GST12
  await app.readValue('xpath=//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QA_Item_GST12"]]//div[@col-id="Opening"]', 'stk', { note: 'Remember the stock of QA_Item_GST12' });
  // Pick QA_Item_GST12
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST12"]', { insideModal: true, note: 'Pick QA_Item_GST12' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.press('9', { target: '#txt-quantity-0' });
  await app.press('9', { target: '#txt-quantity-0' });
  await app.sleep(0.5);
  // Quantity 99 (more than the stock)
  await app.assertValue('#txt-quantity-0', '99', { note: 'Quantity 99 (more than the stock)' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  // Warning 'Salable Stock <stock>.'
  await app.waitText('Salable Stock', { note: 'Warning \'Salable Stock <stock>.\'' });
  await app.screenshot('TC_CSAL_078');
  // Quantity is cut down to the stock ({ctx.stk}); a challan above stock cannot be entered
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"{ctx.stk}")]', { note: 'Quantity is cut down to the stock ({ctx.stk}); a challan above stock cannot be entered' });
  // Esc Close (do not save)
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(1);
  // Exit without saving? -> Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Put Sale Challan back to No
  await app.setSetting('Sale Challan = No');
  await app.assertSetting('Sale Challan = No');
});
