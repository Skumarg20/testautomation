// TC_013: QA4 written smoke 191010
// Source YAML: test-cases/saved/TC_013.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: studio, draft-lines
// Preconditions:
//   - Created by QA Tester 4 | 2026-11-23 19:12
// spec-hash: f1ba756448fb3811
import { test, expect } from '../../lib/fixtures';

test('QA4 written smoke 191010 → open Sale Bill', { tag: ['@TC_013', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_013', createsData: false });
  // Log in
  await app.note('Log in (the runner signs in before every test)');
  // Open Sale Bill
  await app.openScreen('sale_bill');
  // Verify "Sale"
  await app.assertText('Sale');
});
