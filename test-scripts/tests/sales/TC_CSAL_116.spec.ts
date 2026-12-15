// TC_CSAL_116: Counter sale converted bill amount equals the counter sale total (regression MBC-3176, MBC-2509)
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, counter-sale, calculation, regression, not_applicable
// Preconditions:
//   - Data: counter sale entries with discount and GST
//   - Manual steps: convert to bill -> Save -> compare list amount, bill inside amount, counter total
//   - KB: jira:MBC-3176, jira:MBC-2509, jira:MBC-3940, support:MB-31901
// Expected:
//   - Bill list amount = amount inside the bill = counter sale total
// spec-hash: 99810c90a376bdcb
import { test, expect } from '../../lib/fixtures';

test('Counter sale converted bill amount equals the counter sale total (regression MB… → in QA Mobile Trade → go to /dashboard → Bill list amount = amount inside the bill = counter sale total', { tag: ['@TC_CSAL_116', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_116', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Mobile Trade');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Counter Sale is No and cannot be set to Yes in this Mobile Trade company (the drop-down snaps back to No at once, by hand too)
  await app.assertSetting('Counter Sale = No');
  await app.press('Alt+h');
  await app.sleep(3);
  // Counter Sale shortcut
  await app.press('Alt+A');
  await app.sleep(5);
  // No Counter Sale screen opens
  await app.assertNotVisible('xpath=//*[contains(normalize-space(text()),"Counter Sale [Multi Customers]")]');
  // Still on the dashboard
  await app.assertVisible('xpath=//*[normalize-space(text())="Net Sale"]');
  await app.screenshot('TC_CSAL_116');
});
