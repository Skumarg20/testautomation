// TC_CMAS_030: Ledger opened from the Transport field of a ledger creates a transporter inline
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:all, positive, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Transport Required? = Yes
//   - Manual steps: Create Ledger -> Transport field -> create QA_Trans_Inline -> save -> save ledger
//   - KB: simple-masters-b.md#14-transport (AddTransport opened from Ledger sub.window.transport.ts); careportal:297028#1 (re-checked)
//   - Open question: re-checked KB - careportal:297028 only documents creating a transporter from Master > Other Master > Transport; inline create from the ledger is code-only.
// Expected:
//   - Transporter created and set on the ledger
// Destructive: yes
// spec-hash: 3d9b95890398b76c
import { test, expect } from '../../lib/fixtures';

test('Ledger opened from the Transport field of a ledger creates a transporter inline → in QA Billing General → set Transport Required #1 = Yes → save → Transporter created and set on the ledger', { tag: ['@TC_CMAS_030', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_030', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['Transport Required? = Yes'] });
  // Precondition: Transport Required? = Yes
  await app.ensureSetting('Transport Required? = Yes', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  // Control Room (runner puts it back after the run)
  await app.setSetting('Transport Required #1 = Yes');
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Create ledger
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(3);
  // Party name
  await app.fill('#txtlegername', 'QA_Trans_Party030');
  // Group Sundry Debtors (default)
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
  await app.click('#ddlstation');
  // Station Others
  await app.fill('#ddlstation', 'Oth');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  // Mobile (required)
  await app.fill('#txtMobile', '{{mobile}}', { saveAs: 'mob_1' });
  // Transport sub-window
  await app.click('#btnTransport');
  await app.sleep(2);
  // Transport: new name
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[contains(@id,"ransport") or contains(@formcontrolname,"ransport")]', 'QA_Trans_Inline030', { insideModal: true });
  await app.sleep(2);
  // Create option
  await app.press('F2');
  await app.waitText('Create Transport');
  // Transport name
  await app.fill('#txtTransportName', 'QA_Trans_Inline030', { insideModal: true });
  // Save transport
  await app.click('xpath=(//ngb-modal-window)[last()]//button[contains(normalize-space(.),"Save")]', { insideModal: true });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Transport field shows QA_Trans_Inline030
  await app.assertText('QA_Trans_Inline030');
  // Close the transport sub-window if still open
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // F10 Save
  await app.click('#btn-Save');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Close the form
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Transport
  await app.fill('input[placeholder="Type to search"]', 'Transport', { insideModal: true });
  await app.sleep(2);
  // Open Master / Other Master / Transport
  await app.click('xpath=//p[normalize-space()="Master / Other Master / Transport"]', { insideModal: true });
  await app.sleep(3);
  await app.fill('input[placeholder="Search here.."]', 'QA_Trans', { optional: true });
  await app.sleep(2);
  // Transport master lists it
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_Trans_Inline030"]]');
  await app.screenshot('TC_CMAS_030');
  await app.cleanup(async () => {
    // Click the QA_Trans_Inline030 row
    await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Trans_Inline030"]]');
    // Delete QA_Trans_Inline030
    await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Trans_Inline030"]]//button[starts-with(@id,"Griddeletetbtn")]');
    await app.waitText('Are you sure you want to delete');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
    await app.press('Alt+h');
    await app.sleep(2);
    // Ledger list
    await app.press('Alt+l');
    await app.waitText('Ledger Master');
    await app.sleep(3);
    // Search QA_Trans_Party030
    await app.fill('input[placeholder="Search here.."]', 'QA_Trans_Party030');
    await app.sleep(3);
    // Click the QA_Trans_Party030 row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Trans_Party030"]]');
    // Delete QA_Trans_Party030
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Trans_Party030"]]//button[starts-with(@id,"Griddeletetbtn")]');
    await app.waitText('Are you sure you want to delete');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
    // QA_Trans_Party030 gone
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Trans_Party030"]]');
    await app.press('Alt+h');
    await app.sleep(2);
    // Put the setting back
    await app.setSetting('Transport Required #1 = No');
  });
});
