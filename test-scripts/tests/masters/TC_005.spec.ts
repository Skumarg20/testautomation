// TC_005: TC_CMAS_237 Utilities & Tools shows Data Backup (do not start it)
// Source YAML: test-cases/saved/TC_005.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: studio, draft-lines
// Preconditions:
//   - Created by overnight-agent | 2026-11-18 03:16
// spec-hash: 26fbd776059df61c
import { test, expect } from '../../lib/fixtures';

test('TC_CMAS_237 Utilities & Tools shows Data Backup (do not start it) → open Utilities', { tag: ['@TC_005', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_005', createsData: false });
  // Open Utilities
  await app.openScreen('utilities');
  // Wait 2 seconds
  await app.sleep(2);
  // Verify "Data Backup"
  await app.assertText('Data Backup');
});
