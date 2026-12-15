// TC_PUR_076: Composition supplier or supplier with invalid GSTIN
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, negative, unverified, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase.md PU-12 (no such party; see invalid-GSTIN form questions in sales-invoice.md SI-17/18)
// Expected:
//   - ITC not allowed / blocked; UNVERIFIED
// spec-hash: ce32e239394d77fc
import { test, expect } from '../../lib/fixtures';

test('Composition supplier or supplier with invalid GSTIN → in QA GST Computer Hardware → ITC not allowed / blocked; UNVERIFIED', { tag: ['@TC_PUR_076', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_076', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA GST Computer Hardware');
});
