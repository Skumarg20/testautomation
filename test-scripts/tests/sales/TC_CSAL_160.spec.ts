// TC_CSAL_160: Last 5 bills panel on the right shows the party's last bills when enabled
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, settings, passed
// Preconditions:
//   - Settings: Control Room > Last 5 details showing on right side party wise = Yes (crawl), then No
//   - KB: 17-purchase-sale-entry-reference (4323 'Last five bills panel'); careportal:307790#0
//   - Answered from KB: careportal:307790 - 'Last 5 details showing on right side party wise' = Yes enables the party-wise last 5 details in Sale and Purchase Bill; No disables them.
//   - Data: QA_Party_Interstate with at least 5 earlier bills (made by other cases in this company)
// Expected:
//   - Yes: after selecting a party the right panel lists its last 5 bills; No: panel hidden
// Destructive: yes
// spec-hash: e4a20ff685850c7c
import { test, expect } from '../../lib/fixtures';

test('Last 5 bills panel on the right shows the party\'s last bills when enabled → in QA Pharma Distribution → Yes: after selecting a party the right panel lists its last 5 bills…', { tag: ['@TC_CSAL_160', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_160', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Last 5 details showing on right side party wise = Yes'] });
  // Precondition: Last 5 details showing on right side party wise = Yes
  await app.ensureSetting('Last 5 details showing on right side party wise = Yes', { optionalEnv: true });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Setting = Yes
  await app.setSetting('Last 5 details showing on right side party wise = Yes');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Shortcut: new Sale Bill
  await app.press('Alt+N');
  await app.waitText('Party Name');
  await app.sleep(4);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party QA_Party_Interstate
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.sleep(3);
  // Right panel: Previous Bills
  await app.assertVisible('xpath=//*[normalize-space()="Previous Bills"]');
  // It lists the party's earlier bills (date + bill number)
  await app.assertVisible('xpath=//*[normalize-space()="Previous Bills"]/following::*[contains(normalize-space(),"/2026")][1]');
  // Party panel also shows Last Visit On
  await app.assertVisible('xpath=//*[normalize-space()="Last Visit On"]');
  await app.screenshot('TC_CSAL_160_yes');
  await app.cleanup(async () => {
    // Leave the bill (Esc)
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2.5);
    // Close the party list of the next bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill, if still open
    await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    // Setting = No (as it was)
    await app.setSetting('Last 5 details showing on right side party wise = No');
  });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Shortcut: new Sale Bill
  await app.press('Alt+N');
  await app.waitText('Party Name');
  await app.sleep(4);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party QA_Party_Interstate
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.sleep(3);
  // No Previous Bills panel
  await app.assertNotVisible('xpath=//*[normalize-space()="Previous Bills"]');
  await app.screenshot('TC_CSAL_160_no');
  await app.cleanup(async () => {
    // Leave the bill (Esc)
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2.5);
    // Close the party list of the next bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill, if still open
    await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
