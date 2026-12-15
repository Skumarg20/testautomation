// TC_CACC_069: SEZ sale with valid LUT/Bond appears in B2B as 'SEZ supplies without payment'
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: trade:all, gst, unverified, blocked
// Preconditions:
//   - Data: QA_ SEZ party ledger with LUT / Bond; sale with Sale Type SEZ
//   - Open question: re-checked KB - the SEZ design doc confirms valid LUT/Bond -> B2B 'SEZ supplies without payment', but SEZ sale type availability per trade is not stated.
//   - KB: onedrive SEZ & GST Implementation_v1.0 Fig 1.4; onedrive SEZ transaction and GST implimentation_v1.1#4 (valid LUT/Bond -> B2B, without payment)
// Expected:
//   - B2B with invoice type 'SEZ supplies without payment', zero tax; without valid LUT it is 'SEZ supplies with payment' with IGST
// spec-hash: f531a9441c07f92e
import { test, expect } from '../../lib/fixtures';

test('SEZ sale with valid LUT/Bond appears in B2B as \'SEZ supplies without payment\' → in QA GST Chemist → B2B with invoice type \'SEZ supplies without payment\', zero tax; witho…', { tag: ['@TC_CACC_069', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_069', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA GST Chemist');
});
