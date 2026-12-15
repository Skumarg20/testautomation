// TC_003: TC_CACC_128 Payment list opens (empty company shows the create prompt; columns need at least one voucher)
// Source YAML: test-cases/saved/TC_003.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: studio, draft-lines
// Preconditions:
//   - Created by overnight-agent | 2026-11-18 03:16
//   - CHEMIST AUTOMATION (AGENT) has no payment voucher, so the column grid is not shown; with writes off this checks the empty state
// spec-hash: 7a27e45fbfcb31bd
import { test, expect } from '../../lib/fixtures';

test('TC_CACC_128 Payment list opens (empty company shows the create prompt; columns… → open Payment', { tag: ['@TC_003', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_003', createsData: false });
  // Open Payment
  await app.openScreen('payment');
  // Wait 2 seconds
  await app.sleep(2);
  // Verify "Payment Voucher List"
  await app.assertText('Payment Voucher List');
  // Verify "Create/F2"
  await app.assertText('Create/F2');
});
