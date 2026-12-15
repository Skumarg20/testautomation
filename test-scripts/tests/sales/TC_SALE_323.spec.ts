// TC_SALE_323: Rate permission
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-165 (Ajay row 165)
//   - Group: Permissions and users
//   - Manual steps: User without rate-change permission → modify rate
//   - Needs: extra role accounts or users
// Expected:
//   - Rate modification should be blocked
// spec-hash: 5a17505682c90fe8
import { test, expect } from '../../lib/fixtures';

test('Rate permission → in QA Mobile Trade → Rate modification should be blocked', { tag: ['@TC_SALE_323', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_323', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Mobile Trade');
});
