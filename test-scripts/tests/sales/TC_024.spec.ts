// TC_024: QA4 R3 draft 212021
// Source YAML: test-cases/saved/TC_024.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: studio, draft-lines
// Preconditions:
//   - Created by QA Tester 4 | 2026-11-23 21:20
// spec-hash: 2f4e69b17fe3d491
import { test, expect } from '../../lib/fixtures';

test('QA4 R3 draft 212021 → open Sale Bill', { tag: ['@TC_024', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_024', createsData: false });
  // Log in
  await app.note('Log in (the runner signs in before every test)');
  // Open Sale Bill
  await app.openScreen('sale_bill');
});
