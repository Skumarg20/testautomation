// TC_CSAL_018: SEZ party is always billed with IGST even when its state equals the company state
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p1
// Tags: trade:all, gst, blocked
// Preconditions:
//   - Data: party QA_SEZ registered as SEZ, state = company state; item 12% GST
//   - Manual steps: Sale > Bill > Create -> QA_SEZ -> item qty 1 rate 100
//   - KB: sales-purchase/08 B8 ('SEZ ledgers are forced interstate', processout.transaction.component.ts:9166-9202)
// Expected:
//   - IGST 12% is applied; CGST and SGST are 0
// spec-hash: 8537d27da74947cd
import { test, expect } from '../../lib/fixtures';

test('SEZ party is always billed with IGST even when its state equals the company sta… → in QA GST Garment → IGST 12% is applied; CGST and SGST are 0', { tag: ['@TC_CSAL_018', '@p1', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_018', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA GST Garment');
});
