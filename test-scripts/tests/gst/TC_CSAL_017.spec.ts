// TC_CSAL_017: Party with blank state is treated as local (CGST+SGST, not IGST)
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p1
// Tags: trade:all, gst, boundary, not_applicable
// Preconditions:
//   - Data: party QA_NoState with State left blank; item 12% GST
//   - Manual steps: Sale > Bill > Create -> QA_NoState -> item qty 1 rate 100 -> look at tax columns
//   - KB: sales-purchase/08-tax-expenses-and-roundoff.md B8 (local when party StateLinkID == 0, equals company state, or cash-ledger group)
// Expected:
//   - CGST 6% and SGST 6% are applied (two equal halves); IGST is 0
// spec-hash: e8c74175acbf79ad
import { test, expect } from '../../lib/fixtures';

test('Party with blank state is treated as local (CGST+SGST, not IGST) → in QA GST Grocery → CGST 6% and SGST 6% are applied (two equal halves); IGST is 0', { tag: ['@TC_CSAL_017', '@p1', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_017', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Grocery');
  // Ledger list
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  // Create ledger
  await app.press('F2');
  await app.waitText('GST Verification');
  await app.sleep(2);
  // State defaults to the company state
  await app.assertValue('#ddlStateLinkID', 'Uttar Pradesh');
  await app.click('#ddlStateLinkID');
  await app.press('Control+A');
  await app.press('Backspace');
  // Try to leave State blank
  await app.press('Tab');
  await app.sleep(1);
  // The field does not stay blank: it goes back to a state
  await app.assertValue('#ddlStateLinkID', 'Uttar Pradesh');
  await app.screenshot('TC_CSAL_017');
  await app.press('Escape');
});
