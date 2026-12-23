// TC_CSAL_124: POS bill is always billed to the default Cash ledger
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, pos, not_applicable
// Preconditions:
//   - Manual steps: open POS
//   - KB: sales-purchase/11 N1 (POS ledger forced to default Cash ledger, SetdefaultBill)
// Expected:
//   - Ledger shows the Cash ledger at start of every POS bill
// spec-hash: d78dfea855dfbcaa
import { test, expect } from '../../lib/fixtures';

test('POS bill is always billed to the default Cash ledger → in QA Mobile Trade → go to /dashboard → Ledger shows the Cash ledger at start of every POS bill', { tag: ['@TC_CSAL_124', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_124', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Mobile Trade');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Control Room 'POS?' is No (its drop-down is disabled in this Mobile Trade company)
  await app.assertSetting('POS? = No');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // No POS entry
  await app.assertNotVisible('xpath=//a[normalize-space(.)="POS"]');
  await app.screenshot('TC_CSAL_124');
});
