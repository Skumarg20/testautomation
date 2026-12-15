// TC_SALE_320: Authorization/permission
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-162 (Ajay row 162)
//   - Group: Permissions and users
//   - Manual steps: Login with user without sale-bill permission
//   - Needs: extra role accounts or users
// Expected:
//   - Sale bill should not be accessible
// spec-hash: a160f7fb58924981
import { test, expect } from '../../lib/fixtures';

test('Authorization/permission → in QA Billing General → Sale bill should not be accessible', { tag: ['@TC_SALE_320', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_320', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General');
});
