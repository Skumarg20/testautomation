// TC_MCAU_003: Mobile Trade: Parameters wise Inventory is locked at Yes and cannot be changed to No
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: company   Priority: p1   Category: SUPPORTING
// Tags: trade:mobile, trade:garment, settings, negative, hand-written, not-run-yet
// Preconditions:
//   - Settings: Control Room > search 'Parameter' in a Mobile Trade company
//   - Manual steps: try to change 'Parameters wise Inventory' from Yes to No
//   - KB: jira:MBC-4688 ('In Mobile and Garment trades, Parameter-wise Inventory should default to Yes and be non-editable', Done)
// Expected:
//   - The value stays Yes; the dropdown is disabled / not editable
// Sources: TC_CSAL_016 (passed: header Settings > Control Room > Configure), backend/knowledge/control_room.yaml (select#ddl6005 Parameters wise Inventory), jira:MBC-4688
import { test, expect } from '../../lib/fixtures';

test('Parameters wise Inventory locked in Mobile Trade (MBC-4688) → QA GST Mobile Trade → Control Room → search Parameter → Parameters wise Inventory shows Yes and its drop-down is disabled', { tag: ['@TC_MCAU_003', '@p1', '@company'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_003', createsData: false });
  await app.useCompany('QA GST Mobile Trade');
  await app.assertSetting('Parameters wise Inventory = Yes');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Settings (header) > Control Room > Configure
  await app.click('#aControlRoomSetting');
  await app.sleep(2);
  await app.click('xpath=//*[normalize-space()="Control Room"]/ancestor::*[.//button][1]//button[normalize-space()="Configure"]');
  await app.waitText('Control Room');
  await app.sleep(3);
  await app.fill('#controlRoomSearchField', 'Parameter');
  await app.sleep(2);
  await app.assertVisible('select#ddl6005');
  // Not editable
  await app.assertDisabled('select#ddl6005');
  await app.screenshot('TC_MCAU_003');
  await app.cleanup(async () => {
    await app.goto('/dashboard');
    await app.sleep(3);
    // Value is still Yes
    await app.assertSetting('Parameters wise Inventory = Yes');
  });
});
