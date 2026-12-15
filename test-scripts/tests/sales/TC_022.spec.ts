// TC_022: QA4 R3 ghost 211756
// Source YAML: test-cases/saved/TC_022.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: studio, priority-medium
// Preconditions:
//   - Created by QA Tester 4 | 2026-11-23 21:19
// spec-hash: 23ca87365b1c1b37
import { test, expect } from '../../lib/fixtures';

test('QA4 R3 ghost 211756 → open Sale Bill', { tag: ['@TC_022', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_022', createsData: false });
  // await login(page);
  await app.note('Log in (the runner signs in before every test)');
  // await openScreen(page, 'sale_bill');
  await app.openScreen('sale_bill');
});
