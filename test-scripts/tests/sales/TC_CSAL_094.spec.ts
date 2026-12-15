// TC_CSAL_094: Load Pending Challan = Not Required - no challan window appears on party selection
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, challan, passed
// Preconditions:
//   - Settings: Load Pending Challan = Not Required
//   - Data: QA_Party1 with pending challan
//   - KB: registry 140
//   - Data: QA_Party_Debtor has pending sale challan CH0000002
//   - Settings: Load Pending Challan is changed in the sale bill Settings panel (#loadPendingChallans) and put back to Selection by the steps
// Expected:
//   - Bill goes straight to item entry; the challan stays pending
// spec-hash: 1ecd948d5f15c5cf
import { test, expect } from '../../lib/fixtures';

test('Load Pending Challan = Not Required - no challan window appears on party select… → in QA Pharma Distribution → open Sale Bill → Bill goes straight to item entry; the challan stays pending', { tag: ['@TC_CSAL_094', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_094', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Load Pending Challan = Not Required'] });
  // Precondition: Load Pending Challan = Not Required
  await app.ensureSetting('Load Pending Challan = Not Required', { optionalEnv: true });
  await app.openScreen('sale_bill');
  await app.sleep(3);
  // Settings icon on the sale bill
  await app.clickText('Settings');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting');
  // Load Pending Challan = Not Required
  await app.select('#loadPendingChallans', 'Not Required');
  // Close the panel
  await app.press('Escape');
  await app.sleep(1.5);
  // Back to the date
  await app.click('xpath=//input[starts-with(@id,"txtbillDate")]');
  await app.sleep(1);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // No pending challan window
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Pending Challans of QA_Party_Debtor")]');
  // Cursor goes straight to the first product cell
  await app.assertVisible('#txt-itemLinkID-0:focus');
  await app.screenshot('TC_CSAL_094');
  // Close the bill
  await app.press('Escape');
  await app.sleep(1.5);
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
  // New bill
  await app.openScreen('sale_bill');
  await app.sleep(3);
  // Settings icon on the sale bill
  await app.clickText('Settings');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting');
  // Put Load Pending Challan back to Selection
  await app.select('#loadPendingChallans', 'Selection');
  // Close the panel
  await app.press('Escape');
  await app.sleep(1.5);
  // Back to the date
  await app.click('xpath=//input[starts-with(@id,"txtbillDate")]');
  await app.sleep(1);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Selection: the challan window shows again
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Pending Challans of QA_Party_Debtor")]');
  // The challan is still pending
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id="entryNo"][normalize-space()="CH0000002"]');
  await app.screenshot('TC_CSAL_094_pending');
  // Close the challan window
  await app.press('Escape');
  await app.sleep(2);
  // Close the bill
  await app.press('Escape');
  await app.sleep(1.5);
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
});
