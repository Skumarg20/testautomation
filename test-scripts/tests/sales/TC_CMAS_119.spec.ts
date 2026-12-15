// TC_CMAS_119: Changing the store in a bill asks for confirmation
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, positive, passed
// Preconditions:
//   - Settings: Multi Store = Yes; Data: stores Main Store and QA_Store_2
//   - Manual steps: Sale > Bill -> store picker -> double click QA_Store_2
//   - KB: simple-masters-b.md#13 (AlertMsg.storeConformation ' Are you sure you want to change Store ?')
//   - Data: QA_Store_2 exists (created with code QAS2)
// Expected:
//   - 'Are you sure you want to change Store ?'; Yes switches the store
// spec-hash: e9cc528ded3c4e1c
import { test, expect } from '../../lib/fixtures';

test('Changing the store in a bill asks for confirmation → in QA Computer Hardware → pick QA_Party_Debtor → \'Are you sure you want to change Store ?\'; Yes switches the store', { tag: ['@TC_CMAS_119', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_119', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Computer Hardware', { preconds: ['Multi Store = Yes'] });
  // Precondition: Multi Store = Yes
  await app.ensureSetting('Multi Store = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(3);
  // Multi-store company
  await app.assertSetting('Multi Store = Yes');
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)
  await app.sleep(4, { note: 'Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)' });
  // Closes the opening popups; the bill has a Party field
  await app.expectField('party');
  // Open the party list
  await app.click('[formcontrolname="ledgerName"]', { note: 'Open the party list' });
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.clickText('QA_Party_Debtor', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(3);
  // Close the item list if it opened by itself
  await app.click('xpath=//*[normalize-space()="Select Item"]/..//button[contains(@class,"close")]', { optional: true, insideModal: true });
  // Bill starts in Main Store
  await app.assertValue('input[id^="txtStore"]', 'Main Store');
  // Store field
  await app.click('input[id^="txtStore"]');
  await app.sleep(1);
  // Typing opens the store picker
  await app.press('q');
  await app.waitText('Select Store');
  await app.sleep(1);
  // Select QA_Store_2
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Store_2"]', { insideModal: true, note: 'Select QA_Store_2' });
  // Choose it (same as double click)
  await app.press('Enter', { note: 'Choose it (same as double click)' });
  await app.waitText('Are you sure you want to change Store ?');
  await app.screenshot('TC_CMAS_119');
  // Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  // Store switched to QA_Store_2
  await app.assertValue('input[id^="txtStore"]', 'QA_Store_2');
  await app.cleanup(async () => {
    await app.click('xpath=//*[normalize-space()="Select Item"]/..//button[contains(@class,"close")]', { optional: true, insideModal: true });
    // Leave the empty bill
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
