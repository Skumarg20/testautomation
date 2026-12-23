// TC_CSAL_029: Alt+N opens a new Sale Bill from anywhere
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, keyboard, passed
// Preconditions:
//   - Manual steps: Dashboard -> Alt+N
//   - KB: careportal:304692 (Marg Books Shortcut Keys)
// Expected:
//   - Sale Bill create screen opens
// spec-hash: 17567dbaace0f2c8
import { test, expect } from '../../lib/fixtures';

test('Alt+N opens a new Sale Bill from anywhere → in QA Automobile → Sale Bill create screen opens', { tag: ['@TC_CSAL_029', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_029', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Automobile');
  // Dashboard (Alt+H)
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Alt+N: new Sale Bill
  await app.press('Alt+N');
  // Sale bill opens with the party window
  await app.waitText('Select Party');
  // Tab 'Sale Bill 1'
  await app.assertVisible('xpath=//*[contains(normalize-space(),\'Sale Bill 1\')]');
  await app.assertText('F10 / End');
  await app.screenshot('TC_CSAL_029_8808');
  // Close the party window
  await app.press('Escape');
  await app.sleep(2);
  // Close the empty bill
  await app.press('Escape');
  await app.sleep(2);
  await app.waitText('Net Sale');
});
