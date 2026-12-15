// TC_MSTR_141: Delete a station a ledger uses
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, negative, unverified, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/route-station-area-masters.md ST-07 (UNVERIFIED)
//   - Group: Station
// Expected:
//   - UNVERIFIED: no usage check visible in code (CODE #1979b04e)
// Destructive: yes
// spec-hash: 70e8437b6a827177
import { test, expect } from '../../lib/fixtures';

test('Delete a station a ledger uses → in QA Garment → pick QA_Stn_141_ → save → pick QA_Cust_141_ → UNVERIFIED: no usage check visible in code (CODE #1979b04e)', { tag: ['@TC_MSTR_141', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_141', createsData: true });
  await app.useCompany('QA Garment');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Station
  await app.fill('input[placeholder="Type to search"]', 'Station', { insideModal: true });
  await app.sleep(2);
  // Open Master / Other Master / Station
  await app.click('xpath=//p[normalize-space()="Master / Other Master / Station"]', { insideModal: true });
  await app.waitText('Station');
  await app.sleep(2);
  // Create station
  await app.press('F2');
  await app.sleep(2);
  // Station name
  await app.fill('xpath=(//ngb-modal-window//input[@type="text"])[1]', 'QA_Stn_141_{now}', { insideModal: true });
  // F10 Save
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(.),"Save")]', { insideModal: true });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Create Party
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', 'QA_Cust_141_{now}');
  await app.click('#ddlstation');
  await app.fill('#ddlstation', 'QA_Stn_141_{now}');
  await app.sleep(2);
  await app.press('Enter');
  // Mobile (required)
  await app.fill('#txtMobile', '{{mobile}}', { saveAs: 'mob_1' });
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Station
  await app.fill('input[placeholder="Type to search"]', 'Station', { insideModal: true });
  await app.sleep(2);
  // Open Master / Other Master / Station
  await app.click('xpath=//p[normalize-space()="Master / Other Master / Station"]', { insideModal: true });
  await app.waitText('Station');
  await app.sleep(2);
  await app.fill('xpath=//input[contains(@placeholder,"Search")]', 'QA_Stn_141_{now}');
  await app.sleep(2);
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Stn_141_{now}"]]');
  // Delete
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Stn_141_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Ledger Are Available For This Station.');
  await app.sleep(2);
  // Station stays listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_Stn_141_{now}"]]');
  await app.screenshot('TC_MSTR_141');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Ledger list
    await app.press('Alt+l');
    await app.waitText('Ledger Master');
    await app.sleep(3);
    // Search QA_Cust_141_{now}
    await app.fill('input[placeholder="Search here.."]', 'QA_Cust_141_{now}');
    await app.sleep(3);
    // Click the ledger row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Cust_141_{now}"]]');
    // Delete on that row
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Cust_141_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]');
    await app.waitText('Are you sure you want to delete the selected Record?');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
