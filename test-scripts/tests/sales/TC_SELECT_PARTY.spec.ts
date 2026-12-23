// TC_SELECT_PARTY: select party
// Source YAML: test-cases/saved/TC_SELECT_PARTY.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Preconditions:
//   - Created by ajay | 2026-10-15 15:19
// spec-hash: 29df54c6767816ce
import { test, expect } from '../../lib/fixtures';

test('select party → open Sale Bill', { tag: ['@TC_SELECT_PARTY', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SELECT_PARTY', createsData: false });
  await app.openScreen('sale_bill');
  await app.setParty('cash account');
});
