// TC_GST_011: Generate for an invalid bill shows the IRP error list (invalid GSTIN, address required, tax mismatch)
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, negative, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/e-invoice.md EI-11
// Expected:
//   - NEEDS DECISION (submits to IRP)
// spec-hash: 85dad5d298171a4e
import { test, expect } from '../../lib/fixtures';

test('Generate for an invalid bill shows the IRP error list (invalid GSTIN, address r… → in QA GST Chemist → open Report → NEEDS DECISION (submits to IRP)', { tag: ['@TC_GST_011', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_011', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Chemist');
  await app.openScreen('report');
  await app.clickText('Statutory Report');
  // Statutory Report > E-Invoice
  await app.clickText('E-Invoice');
  await app.waitText('E-Invoice Summary');
  await app.sleep(2);
  // Tick B2B
  await app.click('#b2b');
  await app.click('role=button:Submit');
  await app.sleep(4);
  // The B2B bill of QA_Party_B2B is not listed: e-invoicing is not set up for this company, so Generate cannot be reached
  await app.screenshot('TC_GST_011');
});
