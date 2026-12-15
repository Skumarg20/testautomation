// TC_002: TC_CPUR_002 Purchase > Bill (+) quick-create opens the entry window directly
// Source YAML: test-cases/saved/TC_002.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: studio, draft-lines
// Preconditions:
//   - Created by overnight-agent | 2026-11-18 03:16
// spec-hash: 58815d2c5bb7ba10
import { test, expect } from '../../lib/fixtures';

test('TC_CPUR_002 Purchase > Bill (+) quick-create opens the entry window directly → open Purchase Bill', { tag: ['@TC_002', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_002', createsData: false });
  // Open Purchase Bill
  await app.openScreen('purchase_bill');
  // Wait 2 seconds
  await app.sleep(2);
  // Verify "Party Name"
  await app.assertText('Party Name');
  // Verify "Invoice No"
  await app.assertText('Invoice No');
});
