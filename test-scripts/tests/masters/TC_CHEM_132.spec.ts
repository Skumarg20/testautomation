// TC_CHEM_132: Create a salt with every More Info field and see all values again on edit
// Source: test-cases/trades/trade_chemist_pharma.yaml (manual case); written as a Playwright script on 11-Dec-2026.
// Reviewer remark (TestCase_withRemark.xlsx): "Salt creation has more columns like Note, TB Item dropdown, Status
//   dropdown and Prohibited; they also need to be included" -> all four are filled and checked here.
// Note: the manual step "Maximum Rate = 50" is left out: Create Salt (QA Chemist, V 4.3.617.b) has no Maximum Rate field.
// Module: masters   Priority: p2
// Tags: trade:chemist, trade:pharma, salt, masters
// Preconditions:
//   - Company QA Chemist (business type 5); Control Room 'Salt Master' = Yes; user with Salt Add / Modify / Delete rights
//   - Salt QA_Slt132_TMP must not exist (the test deletes it at the end)
// Expected:
//   - Salt saved and shown in the Salt List
//   - On edit every value is as entered: Indication, Dosage (2 lines), Side Effects (2 lines), Special Precautions,
//     Drug Interactions, Note, TB Item = Tramadol, Narcotic = No, Schedule H = Yes, Schedule H1 = No,
//     Status = Continue, Prohibited = Yes
// Destructive: yes (creates and deletes QA_Slt132_TMP)
import { test, expect } from '../../lib/fixtures';

test('Create Salt With All More Info Fields → Open Salt List In QA Chemist → Create/F2 → Salt Name QA_Slt132_TMP → Tick More Info → Fill Indication, Dosage, Side Effects, Special Precautions, Drug Interactions, Note → TB Item Tramadol → Narcotic No, Schedule H Yes, Schedule H1 No → Status Continue → Prohibited Yes → Save → Open Salt In Edit → Every Value Is Kept', { tag: ['@TC_CHEM_132', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_132', createsData: true });
  await app.useCompany('QA Chemist', { preconds: ['Salt Master = Yes'] });
  await app.ensureSetting('Salt Master = Yes', { optionalEnv: true });
  await app.openScreen('salt');
  await app.waitText('Salt List');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Salt');
  await app.sleep(2);
  await app.fill('#txtSaltName', 'QA_Slt132_TMP');
  // More Info shows the detail fields
  await app.click('#purpose');
  await app.sleep(1);
  await app.fill('#txtIndication', 'QA fever and pain');
  await app.fill('#txtDosage', 'QA 1 tab twice a day');
  await app.fill('#txtDosage2', 'QA after food');
  await app.fill('#txtSideEffect', 'QA nausea');
  await app.fill('#txtSideEffect2', 'QA rash');
  await app.fill('#txtSpecialPrecautions', 'QA liver patients');
  await app.fill('#txtDrugInteractions', 'QA warfarin');
  await app.fill('#txtRemark', 'QA note 132');
  await app.select('#tbitemtype', 'Tramadol');
  await app.select('#drpNarcotic', 'No');
  await app.select('#drpSchedule', 'Yes');
  await app.select('#drpScheduleH1', 'No');
  await app.select('#drpContinued', 'Continue');
  await app.select('#drpProhibited', 'Yes');
  await app.screenshot('TC_CHEM_132_filled');
  // F10 Save
  await app.click('#btn-Save', { insideModal: true });
  await app.sleep(3);
  // The create window stays open for the next salt: close it
  await app.click('#btn-Close', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Salt List shows the salt
  await app.fill('#SearchBox', 'QA_Slt132_TMP');
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="name"][normalize-space()="QA_Slt132_TMP"]]');
  // Open it in Edit
  await app.click('xpath=//div[@role="row"][.//div[@col-id="name"][normalize-space()="QA_Slt132_TMP"]]');
  await app.click('xpath=//div[@role="row"][.//div[@col-id="name"][normalize-space()="QA_Slt132_TMP"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('Modify Salt');
  await app.sleep(2);
  await app.assertValue('#txtSaltName', 'QA_Slt132_TMP');
  await app.assertValue('#txtIndication', 'QA fever and pain');
  await app.assertValue('#txtDosage', 'QA 1 tab twice a day');
  await app.assertValue('#txtDosage2', 'QA after food');
  await app.assertValue('#txtSideEffect', 'QA nausea');
  await app.assertValue('#txtSideEffect2', 'QA rash');
  await app.assertValue('#txtSpecialPrecautions', 'QA liver patients');
  await app.assertValue('#txtDrugInteractions', 'QA warfarin');
  await app.assertValue('#txtRemark', 'QA note 132');
  await app.assertValue('#tbitemtype', 'Tramadol');
  await app.assertValue('#drpNarcotic', 'No');
  await app.assertValue('#drpSchedule', 'Yes');
  await app.assertValue('#drpScheduleH1', 'No');
  await app.assertValue('#drpContinued', 'Continue');
  await app.assertValue('#drpProhibited', 'Yes');
  await app.screenshot('TC_CHEM_132');
  await app.cleanup(async () => {
    await app.click('#btn-Close', { optional: true, insideModal: true });
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Clean-up: delete the test salt
    await app.openScreen('salt');
    await app.sleep(2);
    await app.fill('#SearchBox', 'QA_Slt132_TMP');
    await app.sleep(3);
    await app.click('xpath=//div[@role="row"][.//div[@col-id="name"][normalize-space()="QA_Slt132_TMP"]]', { optional: true });
    await app.click('xpath=//div[@role="row"][.//div[@col-id="name"][normalize-space()="QA_Slt132_TMP"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.waitText('Are you sure you want to delete the selected Record?', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="name"][normalize-space()="QA_Slt132_TMP"]]');
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
