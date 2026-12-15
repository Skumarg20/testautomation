// TC_MSTR_162: Delete a code set on an item
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, negative, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/unit-uqc-hsn-rate-masters.md HS-09 (KB #1952d682)
//   - Group: HSN / SAC master
// Expected:
//   - "cannot be deleted"
// Destructive: yes
// spec-hash: 6559ab5c178ec20a
import { test, expect } from '../../lib/fixtures';

test('Delete a code set on an item → in QA Billing General → "cannot be deleted"', { tag: ['@TC_MSTR_162', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_162', createsData: false });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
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
  // Search 12345678
  await app.fill('input[placeholder="Search here.."]', '12345678');
  await app.sleep(2.5);
  // HSN 12345678 (set on QA items) is listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="12345678"]]');
  // Delete on its row
  await app.click('xpath=//div[@role="row"][.//div[normalize-space()="12345678"]]//button[starts-with(@id,"Griddeletetbtn")]');
  // Confirmation asked first
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(1.5);
  // Refused: items use the code
  await app.assertText('Item Are Available For This Hsn.');
  await app.screenshot('TC_MSTR_162');
  await app.sleep(2);
  // Search 12345678
  await app.fill('input[placeholder="Search here.."]', '12345678');
  await app.sleep(2.5);
  // 12345678 still listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="12345678"]]');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
