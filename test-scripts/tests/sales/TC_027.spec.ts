// TC_027: QA4 R4 ghost 221159
// Source YAML: test-cases/saved/TC_027.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: studio, priority-medium
// Preconditions:
//   - Created by QA Tester 4 | 2026-11-23 22:13
// spec-hash: f4b830d7a7a3d7d9
import { test, expect } from '../../lib/fixtures';

test('QA4 R4 ghost 221159 → open Sale Bill', { tag: ['@TC_027', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_027', createsData: false });
  // await login(page);
  await app.note('Log in (the runner signs in before every test)');
  // await openScreen(page, 'sale_bill');
  await app.openScreen('sale_bill');
});
