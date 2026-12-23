// TC_023: QA4 R3 trav 211756
// Source YAML: test-cases/saved/TC_023.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: studio, draft-lines
// Preconditions:
//   - Created by QA Tester 4 | 2026-11-23 21:19
// spec-hash: ff5ddaed5b8d765b
import { test, expect } from '../../lib/fixtures';

test('QA4 R3 trav 211756', { tag: ['@TC_023', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_023', createsData: false });
  // Log in
  await app.note('Log in (the runner signs in before every test)');
});
