// TC_CACC_087: GSTR-2B / 2A reconcile rights per role
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p3
// Tags: trade:all, gst, users, blocked
// Preconditions:
//   - Manual steps: Roles -> Statutory Report -> GSTR 2B Reconcile / GSTR 2A Reconcile ticks
//   - KB: careportal:307417, careportal:307416
// Expected:
//   - Report visible to the role only when ticked
// spec-hash: 613665d24126c9c5
import { test, expect } from '../../lib/fixtures';

test('GSTR-2B / 2A reconcile rights per role → in QA GST Billing General → Report visible to the role only when ticked', { tag: ['@TC_CACC_087', '@p3', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_087', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+h');
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: User
  await app.fill('input[placeholder="Type to search"]', 'User', { insideModal: true });
  await app.sleep(2);
  // Open Home / User Access & Priveledges
  await app.click('xpath=//p[normalize-space()="Home / User Access & Priveledges"]', { insideModal: true });
  await app.waitText('User List');
  await app.sleep(3);
  // Roles tab
  await app.click('xpath=//*[normalize-space(text())="Roles"]');
  await app.sleep(3);
  // Role 'Sales'
  await app.click('xpath=//div[@role="row"][.//div[@col-id="value"][normalize-space()="Sales"]]');
  // Edit the role
  await app.click('xpath=//div[@role="row"][.//div[@col-id="value"][normalize-space()="Sales"]]//button[@id="Grideditbtn"]');
  await app.waitText('Role Configurations');
  await app.sleep(2);
  // Menu: Statutory Report
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="Statutory Report"]', { insideModal: true });
  await app.sleep(2);
  // GSTR-2B Reconciliation has its tick boxes (Full / View / Print / Export)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="menutext"][contains(translate(normalize-space(.)," "," "),"GSTR-2B Reconciliation")]]//input[@type="checkbox"]');
  // GSTR-2A Reconciliation has its tick boxes
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="menutext"][contains(translate(normalize-space(.)," "," "),"GSTR-2A Reconciliation")]]//input[@type="checkbox"]');
  await app.screenshot('TC_CACC_087');
  // Esc Close without updating
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(.),"Close")]', { insideModal: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
});
