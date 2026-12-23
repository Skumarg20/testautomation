// TC_019: QA4 R2 dbl 201427
// Source YAML: test-cases/saved/TC_019.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: general   Priority: p2
// Tags: studio, priority-medium
// Preconditions:
//   - Created by QA Tester 4 | 2026-11-23 20:14
// Expected:
//   - Log in → Open Sale Bill
// spec-hash: 800fa7ad0b37721f
import { test, expect } from '../../lib/fixtures';

test('QA4 R2 dbl 201427 → open Sale Bill → Log in → Open Sale Bill', { tag: ['@TC_019', '@p2', '@general'] }, async ({ app }) => {
  app.meta({ id: 'TC_019', createsData: false });
  // Log in
  await app.note('Log in (the runner signs in before every test)');
  // Open Sale Bill
  await app.openScreen('sale_bill');
});
