// TC_SALE_282: add and remove ledger from mode of payment window
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-041 (Ajay row 41)
//   - Group: Payment (MOP)
//   - Manual steps: on mode of payment window click on settings add ledger and also remove ledger
//   - Needs: changes tenant settings, xdist group
//   - Setting: Mode of Payment required in Sale = Yes (was No; the steps set it and put it back to No)
//   - Data: QA_Item_GST12; MOP ledgers Cash Account, Google Pay, MargPay, Paytm, PhonePe. Nothing is saved (bill closed without saving); PhonePe is removed and added back so the MOP list ends as it started
// Expected:
//   - In the Mode Of Payment window the gear opens Add (F2) / Delete (Del); Delete removes the selected ledger (PhonePe) from the MOP list, Add opens Select CashorBank and the chosen ledger comes back in the list
// Destructive: yes
// spec-hash: fafe21a880a9fba7
import { test, expect } from '../../lib/fixtures';

test('add and remove ledger from mode of payment window → in QA Billing General → set Mode of Payment required in Sale = Yes → In the Mode Of Payment window the gear opens Add (F2) / Delete (Del)…', { tag: ['@TC_SALE_282', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_282', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['Mode of Payment required in Sale = Yes'] });
  // Precondition: Mode of Payment required in Sale = Yes
  await app.ensureSetting('Mode of Payment required in Sale = Yes', { optionalEnv: true });
  // MOP window on save (was No)
  await app.setSetting('Mode of Payment required in Sale = Yes');
  // New sale bill (Cash Account)
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Product cell opens Select Item
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { note: 'Product cell opens Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.clickText('QA_Item_GST12', { insideModal: true });
  await app.press('Enter');
  // Qty 3 x 100 = 300
  await app.press('3', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Leave the grid
  await app.clickText('Bill No.');
  // Save (first F10 stops on Mobile No.)
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  await app.screenshot('TC_SALE_282_before');
  // Gear: MOP settings mode (Add / Delete buttons)
  await app.click('xpath=//ngb-modal-window//a[@id="aControlRoomSetting"]', { insideModal: true });
  // Add / Delete buttons shown
  await app.assertVisible('xpath=//ngb-modal-window//button[contains(normalize-space(),"Delete")]');
  // Select PhonePe
  await app.clickText('PhonePe', { insideModal: true, note: 'Select PhonePe' });
  // Remove it from the MOP list
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Delete")]', { insideModal: true });
  await app.sleep(2);
  // PhonePe gone
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@row-index][.//div[@col-id="LedgerName" and contains(.,"PhonePe")]]');
  await app.screenshot('TC_SALE_282_removed');
  // Add (F2)
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Add")]', { insideModal: true });
  await app.waitText('Select CashorBank');
  await app.sleep(2);
  await app.clickText('PhonePe', { insideModal: true });
  // Add PhonePe back
  await app.press('Enter');
  await app.sleep(2);
  // PhonePe back in the MOP list
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index][.//div[@col-id="LedgerName" and contains(.,"PhonePe")]]');
  await app.screenshot('TC_SALE_282_added');
  // Leave settings mode
  await app.click('xpath=//ngb-modal-window//a[@id="aControlRoomSetting"]', { insideModal: true });
  await app.sleep(2);
  // Close the MOP window without saving
  await app.click('xpath=//ngb-modal-window//form[@id="madeOfPaymentForm"]//*[contains(@class,"close")]', { insideModal: true });
  await app.sleep(2);
  // Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  // Leave the blank bill
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  // Restore
  await app.setSetting('Mode of Payment required in Sale = No');
});
