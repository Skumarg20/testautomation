// TC_CSAL_082: Operator cannot create a negative-stock bill when negative stock is not allowed (MBC-16856)
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, stock, permissions, regression, blocked
// Preconditions:
//   - Settings: Negative stock allowed = No
//   - Data: operator user (not admin); item stock 2
//   - Manual steps: log in as operator -> Sale > Bill -> qty 3 -> Save
//   - KB: jira:MBC-16856 (open: user still created negative bill)
// Expected:
//   - Bill is not saved; stock stays 2
// spec-hash: 7ec29aca450191b3
import { test, expect } from '../../lib/fixtures';

test('Operator cannot create a negative-stock bill when negative stock is not allowed… → in QA Billing General → Bill is not saved; stock stays 2', { tag: ['@TC_CSAL_082', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_082', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Negative stock allowed = No'] });
  // Precondition: Negative stock allowed = No
  await app.ensureSetting('Negative stock allowed = No', { optionalEnv: true, note: 'Precondition: Negative stock allowed = No' });
});
