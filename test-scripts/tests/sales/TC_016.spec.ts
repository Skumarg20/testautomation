// TC_016: QA4 R2 api 195352 v2
// Source YAML: test-cases/saved/TC_016.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: studio, priority-high
// Preconditions:
//   - Created by QA Tester 4 | 2026-11-23 19:53
// Expected:
//   - R2 UI resave
// spec-hash: aa840e2d66499723
import { test, expect } from '../../lib/fixtures';

test('QA4 R2 api 195352 v2 → open Sale Bill → R2 UI resave', { tag: ['@TC_016', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_016', createsData: false });
  // Log in
  await app.note('Log in (the runner signs in before every test)');
  // Open Sale Bill
  await app.openScreen('sale_bill');
});
