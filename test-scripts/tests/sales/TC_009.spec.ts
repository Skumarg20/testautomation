// TC_009: TC_CSAL_124 POS bill is always billed to the default Cash ledger
// Source YAML: test-cases/saved/TC_009.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: studio, draft-lines
// Preconditions:
//   - Created by overnight-agent | 2026-11-18 03:16
// spec-hash: 829d515e1c65f546
import { test, expect } from '../../lib/fixtures';

test('TC_CSAL_124 POS bill is always billed to the default Cash ledger → open Sale Pos', { tag: ['@TC_009', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_009', createsData: false });
  // Open Sale POS
  await app.openScreen('sale_pos');
  // Wait 2 seconds
  await app.sleep(2);
  // Verify "Cash"
  await app.assertText('Cash');
});
