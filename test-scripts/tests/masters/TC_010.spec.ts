// TC_010: TC_CMAS_130 Rate Master > Price List opens the item rate grid with its function keys
// Source YAML: test-cases/saved/TC_010.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: studio, draft-lines
// Preconditions:
//   - Created by overnight-agent | 2026-11-18 03:16
// spec-hash: f02bb1d42d3db299
import { test, expect } from '../../lib/fixtures';

test('TC_CMAS_130 Rate Master > Price List opens the item rate grid with its function… → open Price List', { tag: ['@TC_010', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_010', createsData: true });
  // Open Price List
  await app.openScreen('price_list');
  // Wait 2 seconds
  await app.sleep(2);
  // Verify "F4"
  await app.assertText('F4');
  // Verify "F6"
  await app.assertText('F6');
  // Verify "F7"
  await app.assertText('F7');
  // Verify "F8"
  await app.assertText('F8');
  // Verify "F9"
  await app.assertText('F9');
  // Verify "Create/F2"
  await app.assertText('Create/F2');
  // Verify "Available Stock"
  await app.assertText('Available Stock', { note: 'Verify "Available Stock"' });
});
