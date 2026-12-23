// TC_026: QA4 R4 api 221159 v2
// Source YAML: test-cases/saved/TC_026.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: studio, priority-high
// Preconditions:
//   - Created by QA Tester 4 | 2026-11-23 22:11
// Expected:
//   - R4 UI resave desc
// spec-hash: 6348e1ec8f16d62e
import { test, expect } from '../../lib/fixtures';

test('QA4 R4 api 221159 v2 → open Sale Bill → R4 UI resave desc', { tag: ['@TC_026', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_026', createsData: false });
  // Log in
  await app.note('Log in (the runner signs in before every test)');
  // Open Sale Bill
  await app.openScreen('sale_bill');
  // Verify "Sale"
  await app.assertText('Sale');
});
