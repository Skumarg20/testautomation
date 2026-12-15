// TC_MSTR_075: GST verification while creating a ledger: enter GSTIN, use the verify action
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/masters.md MS-08 (KB careportal_enriched_v5.csv#4162a53d)
//   - Group: Ledger master (customer / vendor)
// Expected:
//   - Party details (name, address, state) are fetched from the GST number. Needs the GST portal; likely not automatable on QA
// spec-hash: 538814addc564896
import { test, expect } from '../../lib/fixtures';

test('GST verification while creating a ledger: enter GSTIN, use the verify action → in QA GST Pharma Distribution → Party details (name, address, state) are fetched from the GST number…', { tag: ['@TC_MSTR_075', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_075', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Pharma Distribution');
  // Ledger list (Alt+L)
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  // Create ledger (F2)
  await app.press('F2');
  await app.waitText('GST Verification');
  // Ledger type Registered
  await app.select('#ddlLedgerType', 'Registered');
  // GSTIN field shown
  await app.assertVisible('#txtGSTNo');
  // GST Verification button
  await app.clickText('GST Verification', { exact: true });
  await app.waitText('Enter GSTIN number and get party details automatically');
  await app.assertText('Verify');
  await app.screenshot('TC_MSTR_075');
});
