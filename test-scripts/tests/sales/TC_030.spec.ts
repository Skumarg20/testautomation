// TC_030: QA4 R4 draft 222443
// Source YAML: test-cases/saved/TC_030.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: studio, draft-lines
// Preconditions:
//   - Created by QA Tester 4 | 2026-11-23 22:25
// spec-hash: 105fc9efb0a639e0
import { test, expect } from '../../lib/fixtures';

test('QA4 R4 draft 222443 → open Sale Bill', { tag: ['@TC_030', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_030', createsData: false });
  // Log in
  await app.note('Log in (the runner signs in before every test)');
  // Open Sale Bill
  await app.openScreen('sale_bill');
});
