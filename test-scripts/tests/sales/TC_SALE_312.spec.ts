// TC_SALE_312: pat- doc at -save
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-208 (Ajay row 208)
//   - Group: Patient/doctor (chemist)
//   - Manual steps: make pat-doc mandatory and save->fill party->press enter->skip pat doc->save
//   - Needs: chemist account
// Expected:
//   - focus should not come on patient doctor and ask to fill while saving the bill
// Destructive: yes
// spec-hash: 8b2bd34f87601c07
import { test, expect } from '../../lib/fixtures';

test('pat- doc at -save → in QA Chemist → set Patient & Doctor Name Y-must N-not = Yes → set Ask patient start and save = Save → focus should not come on patient doctor and ask to fill while saving…', { tag: ['@TC_SALE_312', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_312', createsData: true });
  await app.useCompany('QA Chemist');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.setSetting('Patient & Doctor Name Y-must N-not = Yes');
  await app.setSetting('Ask patient start and save = Save');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.openScreen('sale_bill');
  // Bill date (closes the preferences popup)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Accept today; Cash Account fills
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  await app.sleep(2);
  // Cursor does NOT stop on patient at the start
  await app.assertNotVisible('[formcontrolname="PatientName"]:focus');
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Opens Select Item
  await app.press('Enter', { note: 'Opens Select Item' });
  await app.waitText('Select Item');
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Search here.."]', 'QA_Item_GST12', { insideModal: true });
  await app.waitText('QA_Item_GST12');
  await app.press('Enter');
  await app.waitText('Closing Qty.');
  await app.sleep(2);
  // Take the batch
  await app.press('Enter', { note: 'Take the batch' });
  await app.sleep(2);
  // Qty 1
  await app.fill('#txt-unitToEnteredValue-0', '1');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  // Save
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  await app.sleep(2);
  // Not saved without the patient
  await app.assertNoText('Sale Bill Saved Successfully');
  // Patient asked first, no payment window
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Mode Of Payment")]');
  await app.screenshot('TC_SALE_312_ask');
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Patient Name
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.clickText('CASH Patient', { insideModal: true });
  await app.assertValue('[formcontrolname="DoctorName"]', 'CASH Doctor');
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  await app.click('role=button:SAVE', { insideModal: true });
  // After filling the patient the bill saves
  await app.waitText('Sale Bill Saved Successfully');
  await app.screenshot('TC_SALE_312');
});
