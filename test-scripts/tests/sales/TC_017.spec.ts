// TC_017: QA4 trav 195352
// Source YAML: test-cases/saved/TC_017.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: studio, draft-lines
// Preconditions:
//   - Created by QA Tester 4 | 2026-11-23 19:56
// spec-hash: 2de707dedf0f580a
import { test, expect } from '../../lib/fixtures';

test('QA4 trav 195352', { tag: ['@TC_017', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_017', createsData: false });
  // Log in
  await app.note('Log in (the runner signs in before every test)');
});
