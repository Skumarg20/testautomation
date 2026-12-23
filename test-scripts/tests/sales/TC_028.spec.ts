// TC_028: QA4 R4 trav 221159
// Source YAML: test-cases/saved/TC_028.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: studio, draft-lines
// Preconditions:
//   - Created by QA Tester 4 | 2026-11-23 22:13
// spec-hash: c17b2aaf116b394e
import { test, expect } from '../../lib/fixtures';

test('QA4 R4 trav 221159', { tag: ['@TC_028', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_028', createsData: false });
  // Log in
  await app.note('Log in (the runner signs in before every test)');
});
