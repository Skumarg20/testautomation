// TC_008: TC_COTH_136 Drug Helpline header icon is shown for chemist companies (chemist half)
// Source YAML: test-cases/saved/TC_008.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: studio, draft-lines
// Preconditions:
//   - Created by overnight-agent | 2026-11-18 03:16
// spec-hash: e911b0c49386c01e
import { test, expect } from '../../lib/fixtures';

test('TC_COTH_136 Drug Helpline header icon is shown for chemist companies (chemist h… → open Dashboard', { tag: ['@TC_008', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_008', createsData: false });
  // Open Dashboard
  await app.openScreen('dashboard');
  // Wait 2 seconds
  await app.sleep(2);
  // Verify "Drug Helpline"
  await app.assertText('Drug Helpline');
});
