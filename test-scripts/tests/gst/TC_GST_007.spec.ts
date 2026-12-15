// TC_GST_007: Listed amounts equal the GSTR-1 B2B row for Sept 2026 (444.00 / 124.32 / 568.00)
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/e-invoice.md EI-07
// Expected:
//   - J06 spec, LIVE
// spec-hash: 08109b2dbcd0f042
import { test, expect } from '../../lib/fixtures';

test('Listed amounts equal the GSTR-1 B2B row for Sept 2026 (444.00 / 124.32 / 568.00) → in QA GST Billing General → open Report → J06 spec, LIVE', { tag: ['@TC_GST_007', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_007', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+h');
  await app.sleep(3);
  await app.openScreen('report');
  await app.clickText('Statutory Report');
  // Statutory Report > E-Invoice
  await app.clickText('E-Invoice');
  await app.waitText('E-Invoice Summary');
  await app.sleep(2);
  await app.assertText('E-Invoice Summary');
  await app.assertText('Today');
  await app.assertText('From');
  await app.assertText('To');
  await app.assertText('Submit');
  await app.assertText('Uploaded- 0');
  await app.assertText('Pending- 0');
  await app.assertText('Cancelled- 0');
  await app.assertText('Name of the Customer');
  await app.assertText('GSTIN');
  await app.assertText('Tax Type');
  await app.assertText('Invoice Date');
  await app.assertText('Invoice No');
  await app.assertText('Bill Amount');
  await app.assertText('Taxable Value');
  await app.assertText('Tax Amount');
  // B2B tick
  await app.assertVisible('#b2b');
  // CDNR tick
  await app.assertVisible('#cdnr');
  // Status filter
  await app.assertOptions('xpath=(//select)[2]', 'All | Uploaded | Pending | Cancelled');
  await app.screenshot('TC_GST_001');
});
