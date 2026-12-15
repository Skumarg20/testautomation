// TC_021: QA4 R3 api 211756 v2
// Source YAML: test-cases/saved/TC_021.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: studio, priority-low
// Preconditions:
//   - Created by QA Tester 4 | 2026-11-23 21:17
// Expected:
//   - R3 UI resave desc
// spec-hash: 9097db5b81a866f8
import { test, expect } from '../../lib/fixtures';

test('QA4 R3 api 211756 v2 → open Sale Bill → R3 UI resave desc', { tag: ['@TC_021', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_021', createsData: false });
  // Log in
  await app.note('Log in (the runner signs in before every test)');
  // Open Sale Bill
  await app.openScreen('sale_bill');
  // Verify "Sale"
  await app.assertText('Sale');
});
