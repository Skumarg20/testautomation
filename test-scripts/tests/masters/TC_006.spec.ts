// TC_006: TC_CMAS_240 Dashboard has Dashboard and Getting Started tabs
// Source YAML: test-cases/saved/TC_006.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: studio, draft-lines
// Preconditions:
//   - Created by overnight-agent | 2026-11-18 03:16
// spec-hash: 8408040a80a28abb
import { test, expect } from '../../lib/fixtures';

test('TC_CMAS_240 Dashboard has Dashboard and Getting Started tabs → open Dashboard', { tag: ['@TC_006', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_006', createsData: false });
  // Open Dashboard
  await app.openScreen('dashboard');
  // Wait 2 seconds
  await app.sleep(2);
  // Verify "Dashboard"
  await app.assertText('Dashboard');
  // Verify "Getting Started"
  await app.assertText('Getting Started');
});
