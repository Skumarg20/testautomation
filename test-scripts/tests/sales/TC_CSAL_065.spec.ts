// TC_CSAL_065: Mode of Payment = Yes opens the payment window at save; No saves without it
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, settings, payment, passed
// Preconditions:
//   - Settings: Sale Bill > Settings > Mode of Payment = Yes, then No
//   - KB: careportal:308917
//   - Sale Bill Setting panel 'Mode of Payment Required ?' (#txtisModeofPayment) was Yes in QA Grocery; steps set Yes, then No, then put Yes back (Control Room 'Mode of Payment required in Sale' reads No - the bill follows the panel)
//   - Each run saves two cash bills (QA_MOP065Y, QA_MOP065N)
// Expected:
//   - Yes: Mode of Payment window opens before the bill is saved; No: bill saves directly
// Destructive: yes
// spec-hash: d8709c9d6c90467d
import { test, expect } from '../../lib/fixtures';

test('Mode of Payment = Yes opens the payment window at save; No saves without it → in QA Grocery → pick QA_Item_GST12 → save → Yes: Mode of Payment window opens before the bill is saved; No: bill…', { tag: ['@TC_CSAL_065', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_065', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Grocery', { preconds: ['Mode of Payment = Yes'] });
  // Precondition: Mode of Payment = Yes
  await app.ensureSetting('Mode of Payment = Yes', { optionalEnv: true });
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Sale Bill Setting (settings icon)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  // Mode of Payment Required ? = Yes
  await app.select('#txtisModeofPayment', 'Yes');
  await app.sleep(2);
  await app.assertValue('#txtisModeofPayment', 'Yes');
  // Close the panel (applies at once)
  await app.press('Escape');
  await app.sleep(3);
  // Click the Product cell of row 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Open the item list from Product cell (row 1)
  await app.press('Enter', { target: '#txt-itemLinkID-0', note: 'Open the item list from Product cell (row 1)' });
  await app.waitText('Select Item');
  await app.sleep(2);
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  // Item found in the list
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12")]');
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  // MRP window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  // Take the MRP line
  await app.press('Enter');
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  await app.press('1', { target: '#txt-unitToEnteredValue-0' });
  // Quantity 1
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Line done
  await app.press('Enter', { target: '#txt-discount2-0' });
  await app.sleep(1);
  // Customer Name
  await app.fill('[formcontrolname="PatientName"]', 'QA_MOP065Y');
  // Save
  await app.press('F10');
  await app.sleep(1);
  // Save (second F10 from Bill Discount)
  await app.press('F10');
  await app.sleep(2);
  // Yes: Mode Of Payment window opens before saving
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Mode Of Payment")]');
  // Not saved yet
  await app.assertNoText('Select Format');
  await app.screenshot('TC_CSAL_065_yes');
  // SAVE in Mode Of Payment
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Saved; print popup
  await app.waitText('Select Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(3);
  // Sale Bill Setting (settings icon)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  // Mode of Payment Required ? = No
  await app.select('#txtisModeofPayment', 'No');
  await app.sleep(2);
  await app.assertValue('#txtisModeofPayment', 'No');
  // Close the panel (applies at once)
  await app.press('Escape');
  await app.sleep(3);
  // Click the Product cell of row 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Open the item list from Product cell (row 1)
  await app.press('Enter', { target: '#txt-itemLinkID-0', note: 'Open the item list from Product cell (row 1)' });
  await app.waitText('Select Item');
  await app.sleep(2);
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  // Item found in the list
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12")]');
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  // MRP window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  // Take the MRP line
  await app.press('Enter');
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  await app.press('1', { target: '#txt-unitToEnteredValue-0' });
  // Quantity 1
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Line done
  await app.press('Enter', { target: '#txt-discount2-0' });
  await app.sleep(1);
  // Customer Name
  await app.fill('[formcontrolname="PatientName"]', 'QA_MOP065N');
  // Save
  await app.press('F10');
  await app.sleep(1);
  // Save (second F10 from Bill Discount)
  await app.press('F10');
  await app.sleep(2);
  // No: saved directly (print popup)
  await app.waitText('Select Format');
  // No Mode Of Payment window
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Mode Of Payment")]');
  await app.screenshot('TC_CSAL_065_no');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(3);
  // Sale Bill Setting (settings icon)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  // Mode of Payment Required ? = Yes
  await app.select('#txtisModeofPayment', 'Yes');
  await app.sleep(2);
  await app.assertValue('#txtisModeofPayment', 'Yes');
  // Close the panel (applies at once)
  await app.press('Escape');
  await app.sleep(3);
});
