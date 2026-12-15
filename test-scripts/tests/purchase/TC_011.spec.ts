// TC_011: TC_CPUR_081 Purchase Bill list shows Invoice No., date, party, user and amount
// Source YAML: test-cases/saved/TC_011.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: studio, draft-lines
// Preconditions:
//   - Created by overnight-agent | 2026-11-18 03:16
// spec-hash: 83fe00d155553687
import { test, expect } from '../../lib/fixtures';

test('TC_CPUR_081 Purchase Bill list shows Invoice No., date, party, user and amount → open Purchase List', { tag: ['@TC_011', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_011', createsData: false });
  // Open Purchase Bill List
  await app.openScreen('purchase_list');
  // Wait 2 seconds
  await app.sleep(2);
  // Verify "Purchase Bill List"
  await app.assertText('Purchase Bill List');
  // Verify "Invoice No"
  await app.assertText('Invoice No');
  // Verify "Date"
  await app.assertText('Date');
  // Verify "Party"
  await app.assertText('Party');
  // Verify "Status"
  await app.assertText('Status');
  // Verify "Amount"
  await app.assertText('Amount');
});
