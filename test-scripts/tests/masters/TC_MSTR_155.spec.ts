// TC_MSTR_155: Create: HSN/SAC Code + HSN/SAC Name, Save
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/unit-uqc-hsn-rate-masters.md HS-02 (KB #320937c5)
//   - Group: HSN / SAC master
// Expected:
//   - Code created and listed
// Destructive: yes
// spec-hash: eb5b56df8f232275
import { test, expect } from '../../lib/fixtures';

test('Create: HSN/SAC Code + HSN/SAC Name, Save → in QA GST Chemist → pick QA_HSN_155 → save → Code created and listed', { tag: ['@TC_MSTR_155', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_155', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+h');
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: HSN
  await app.fill('input[placeholder="Type to search"]', 'HSN', { insideModal: true });
  await app.sleep(2);
  // Open Master / Inventory Master / HSN/SAC
  await app.click('xpath=//p[normalize-space()="Master / Inventory Master / HSN/SAC"]', { insideModal: true });
  await app.waitText('HSN/SAC List');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create HSN/SAC');
  // HSN/SAC Code
  await app.fill('#inphsncode', '99887766', { insideModal: true });
  // HSN/SAC Name
  await app.fill('#inphsnname', 'QA_HSN_155', { insideModal: true });
  // F10 Save
  await app.click('#btn-Save', { insideModal: true });
  await app.sleep(3);
  // Code created and listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_HSN_155"]][.//div[normalize-space()="99887766"]]');
  await app.screenshot('TC_MSTR_155');
  await app.cleanup(async () => {
    // HSN 99887766 is listed
    await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="99887766"]]');
    // Delete on the 99887766 row (clean-up so the case can run again)
    await app.click('xpath=//div[@role="row"][.//div[normalize-space()="99887766"]]//button[starts-with(@id,"Griddeletetbtn")]');
    await app.waitText('Are you sure you want to delete the selected Record?');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
    // 99887766 removed
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[normalize-space()="99887766"]]');
  });
});
