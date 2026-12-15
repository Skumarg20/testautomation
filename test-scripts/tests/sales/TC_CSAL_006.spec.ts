// TC_CSAL_006: Changing the party of a saved bill asks to type SURE before the party changes
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, edit, confirmation, app_defect
// Preconditions:
//   - Data: a QA_ sale bill for party QA_Party1 and a second party QA_Party2
//   - Manual steps: Sale > Bill list -> Edit -> Modify -> Spacebar on party -> select QA_Party2
//   - KB: careportal:296945
//   - Data: the steps save a sale bill of QA_Item_GST12 1 x 96.00 for party QA_Pg_19 (left in the list), then try to change its party to QA_Pg_18 through Modify (closed without saving)
// Expected:
//   - Alert 'Are you sure want to change party?' asks the user to type SURE
//   - Without SURE the party stays QA_Party1; after SURE + Enter the party becomes QA_Party2 and Save stores it
//   - Party ledger / outstanding of QA_Party1 drop the bill and QA_Party2 gets it after save
// Known issue: yes
// Destructive: yes
// spec-hash: 092faa08f3e26428
import { test, expect } from '../../lib/fixtures';

test('Changing the party of a saved bill asks to type SURE before the party changes → in QA Billing General → pick QA_Pg_19 → save → Alert \'Are you sure want to change party?\' asks the user to type SURE', { tag: ['@TC_CSAL_006', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_006', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Number of the test bill
  await app.readValue('[formcontrolname="entryNo"]', 'billno');
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_19', { insideModal: true });
  await app.sleep(2.5);
  // First party QA_Pg_19
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_19"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Pg_19');
  // Item list opens after the party
  await app.waitText('QA_Item_GST12');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('1', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  await app.press('9', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('6', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  // Rate 96 (distinct amount)
  await app.assertValue('#txt-salePurchaseRate-0', '96');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(2);
  await app.clickText('Bill No.');
  // Save the bill for QA_Pg_19
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  // Saved: the Print window opens
  await app.waitText('Select Format');
  // Close the Print window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(3);
  // Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving (asked only when the bill has data)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Sale bill list
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  await app.sleep(3);
  // Select the test bill (its number, party QA_Pg_19)
  await app.click('xpath=//div[contains(concat(" ",@class," ")," ag-row ")][.//div[@col-id][normalize-space()="QA_Pg_19"]]//div[@col-id][normalize-space()="{ctx.billno}"]', { note: 'Select the test bill (its number, party QA_Pg_19)' });
  await app.sleep(1);
  // Open the bill
  await app.press('Enter');
  await app.waitText('Bill Details');
  await app.sleep(4);
  // Safety: the opened bill is the test bill
  await app.assertValue('[formcontrolname="entryNo"]', '{ctx.billno}');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Pg_19');
  // Modify
  await app.click('xpath=//button[contains(normalize-space(),\'Modify\')]');
  await app.sleep(4);
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_18', { insideModal: true });
  await app.sleep(2.5);
  // Pick another party QA_Pg_18
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_18"]', { insideModal: true, note: 'Pick another party QA_Pg_18' });
  await app.press('Enter');
  await app.sleep(4);
  await app.screenshot('TC_CSAL_006');
  // App asks to confirm the party change and to type SURE (careportal:296945)
  await app.waitText('Are you sure want to change party');
  await app.cleanup(async () => {
    // Close the bill
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
    // Exit without saving (asked only when the bill has data)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
  });
});
