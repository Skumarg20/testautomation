// TC_SALE_297: Check focus should be on bill date
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-003 (Sale checklist row 3)
//   - Group: Keyboard and navigation
//   - Needs: any trade
//   - Sale BackDate Billing = Yes (steps set it and put it back to No)
// Expected:
//   - Cursor is on Bill Date when a new sale bill opens (when the date can be changed: Sale BackDate Billing = Yes)
// Destructive: yes
// spec-hash: 8f146cf75f4b52df
import { test, expect } from '../../lib/fixtures';

test('Check focus should be on bill date → in QA Grocery → set Sale BackDate Billing = Yes → set Sale BackDate Billing = No → Cursor is on Bill Date when a new sale bill opens (when the date can…', { tag: ['@TC_SALE_297', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_297', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Grocery');
  // Bill date can be changed (otherwise the date is fixed and the cursor starts in Product)
  await app.setSetting('Sale BackDate Billing = Yes');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Cursor is on Bill Date when the bill opens
  await app.assertVisible('input[class*="mydate"]:focus');
  await app.screenshot('TC_SALE_297');
  // Leave the empty bill
  await app.press('Alt+h');
  await app.sleep(2);
  // Put the setting back
  await app.setSetting('Sale BackDate Billing = No');
});
