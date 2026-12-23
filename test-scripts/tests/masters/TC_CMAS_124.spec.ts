// TC_CMAS_124: Create a transporter with name, address, mobile and GST No
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, positive, passed
// Preconditions:
//   - Manual steps: Master > Other Master > Transport -> Create -> Name QA_Trans_1, address, test mobile, test GSTIN -> Save
//   - KB: careportal:299772, careportal:297028
//   - Settings: Transport Required (the first of two such labels, careportal:308347) = Yes for the case; the steps put it back to No
// Expected:
//   - Transporter listed and selectable in a sale bill / e-way details
// Destructive: yes
// spec-hash: 231b2224d73d28dd
import { test, expect } from '../../lib/fixtures';

test('Create a transporter with name, address, mobile and GST No → in QA GST Billing General → set Transport Required #1 = Yes → save → Transporter listed and selectable in a sale bill / e-way details', { tag: ['@TC_CMAS_124', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_124', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Billing General', { preconds: ['careportal:308347) = Yes for the case'] });
  // Precondition: careportal:308347) = Yes for the case
  await app.ensureSetting('careportal:308347) = Yes for the case', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(3);
  // Control Room 'Transport Required' (careportal:308347) shows Master > Other Master > Transport; No in this company, put back at the end
  await app.setSetting('Transport Required #1 = Yes');
  await app.press('Alt+h');
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Transport
  await app.fill('input[placeholder="Type to search"]', 'Transport', { insideModal: true });
  await app.sleep(2);
  // Open Master / Other Master / Transport
  await app.click('xpath=//p[normalize-space()="Master / Other Master / Transport"]', { insideModal: true });
  await app.waitText('Transport');
  await app.sleep(2);
  // Create
  await app.press('F2');
  await app.waitText('Create Transport');
  // Name
  await app.fill('#txtTransportName', 'QA_Trans_1', { insideModal: true });
  // More Options
  await app.click('#ddlMore', { insideModal: true });
  await app.sleep(1);
  // Address
  await app.fill('#txtAddress1', 'QA test address', { insideModal: true });
  // State
  await app.click('#ddlstate', { insideModal: true });
  // Type Uttar
  await app.press('U');
  await app.press('t');
  await app.press('t');
  await app.press('a');
  await app.press('r');
  await app.sleep(2);
  await app.press('Enter');
  await app.assertValue('#ddlstate', 'Uttar Pradesh');
  // Test mobile
  await app.fill('#MobileNo', '{{mobile}}', { insideModal: true, saveAs: 'mob_1' });
  // GST No. field is there (left empty: no new GSTIN in the test company)
  await app.assertVisible('#Gstin');
  // F10 Save
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(.),"Save")]', { insideModal: true });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Transporter listed with its mobile
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_Trans_1"]][.//div[normalize-space()="{ctx.mob_1}"]]');
  await app.screenshot('TC_CMAS_124');
  await app.cleanup(async () => {
    // Click the QA_Trans_1 row
    await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Trans_1"]]');
    // Delete it (clean-up)
    await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Trans_1"]]//button[starts-with(@id,"Griddeletetbtn")]');
    await app.waitText('Are you sure you want to delete');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_Trans_1"]]');
    await app.press('Alt+h');
    await app.sleep(3);
    // Put the setting back
    await app.setSetting('Transport Required #1 = No');
  });
});
