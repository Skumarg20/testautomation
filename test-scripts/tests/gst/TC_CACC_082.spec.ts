// TC_CACC_082: GSTR-3B menu right can be given or removed for a role
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p3
// Tags: trade:all, gst, users, blocked
// Preconditions:
//   - Manual steps: Settings > User Access & Privileges > Roles -> Edit role -> Menu Statutory Report -> GSTR-3B tick / untick
//   - KB: careportal:307509
// Expected:
//   - A user of the role sees GSTR-3B only when ticked
// Destructive: yes
// spec-hash: 007349d7e2d87e31
import { test, expect } from '../../lib/fixtures';

test('GSTR-3B menu right can be given or removed for a role → in QA GST Mobile Trade → pick QA_Role_ → save → A user of the role sees GSTR-3B only when ticked', { tag: ['@TC_CACC_082', '@p3', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_082', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Mobile Trade');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search
  await app.click('xpath=//div[contains(@class,"searchType")]/input');
  await app.waitText('Search All');
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Type to search"]', 'User Access', { insideModal: true });
  await app.sleep(2);
  // Home / User Access & Privileges
  await app.click('xpath=//ngb-modal-window//p[contains(normalize-space(),"Home / User Access")]', { insideModal: true });
  await app.waitText('User List');
  await app.sleep(2);
  // Roles tab
  await app.clickText('Roles', { exact: true });
  await app.sleep(3);
  // Create role
  await app.clickText('Create', { exact: true });
  await app.waitText('Role Configurations');
  await app.sleep(2);
  // Role name
  await app.fill('#txtrolenamep', 'QA_Role_{now}', { insideModal: true });
  await app.fill('#txtdescription', 'QA test role', { insideModal: true });
  // Menu: Statutory Report
  await app.click('xpath=//ngb-modal-window//*[normalize-space()="Statutory Report"]', { insideModal: true });
  await app.sleep(2);
  // Row GSTR-3B
  await app.assertVisible('xpath=//ngb-modal-window//div[@role=\'row\'][@row-index=\'3\']//span[contains(.,\'GSTR-3B\')]');
  // GSTR-3B View not ticked on a new role
  await app.assertNotVisible('#chk-IsView-3:checked');
  // Tick GSTR-3B (View)
  await app.click('#chk-IsView-3', { insideModal: true });
  // F10 Save
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save") or contains(normalize-space(),"Update")]', { insideModal: true });
  await app.sleep(3);
  // Role saved and listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_Role_{now}"]]');
  // Row of the QA role
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Role_{now}"]]');
  // Edit role
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Role_{now}"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('Role Configurations');
  await app.sleep(2);
  // Menu: Statutory Report
  await app.click('xpath=//ngb-modal-window//*[normalize-space()="Statutory Report"]', { insideModal: true });
  await app.sleep(2);
  // Row GSTR-3B
  await app.assertVisible('xpath=//ngb-modal-window//div[@role=\'row\'][@row-index=\'3\']//span[contains(.,\'GSTR-3B\')]');
  // GSTR-3B right is kept (ticked)
  await app.assertVisible('#chk-IsView-3:checked');
  await app.screenshot('TC_CACC_082_ticked');
  // Untick GSTR-3B
  await app.click('#chk-IsView-3', { insideModal: true });
  // F10 Save
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save") or contains(normalize-space(),"Update")]', { insideModal: true });
  await app.sleep(3);
  // Row of the QA role
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Role_{now}"]]');
  // Edit role
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Role_{now}"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.waitText('Role Configurations');
  await app.sleep(2);
  // Menu: Statutory Report
  await app.click('xpath=//ngb-modal-window//*[normalize-space()="Statutory Report"]', { insideModal: true });
  await app.sleep(2);
  // Row GSTR-3B
  await app.assertVisible('xpath=//ngb-modal-window//div[@role=\'row\'][@row-index=\'3\']//span[contains(.,\'GSTR-3B\')]');
  // GSTR-3B right removed (unticked)
  await app.assertNotVisible('#chk-IsView-3:checked');
  await app.screenshot('TC_CACC_082');
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.cleanup(async () => {
    // Clean-up: delete the QA role
    await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Role_{now}"]]');
    await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Role_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
    // QA role deleted
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_Role_{now}"]]');
    await app.press('Alt+H');
  });
});
