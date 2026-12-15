// TC_GST_013: Cancel an IRN within 24 h with a reason
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, positive, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/e-invoice.md EI-13
// Expected:
//   - NEEDS DECISION; never cancel an IRN the test did not create
// spec-hash: 8b5658bf1aa0407f
import { test, expect } from '../../lib/fixtures';

test('Cancel an IRN within 24 h with a reason → in QA GST Billing General → open Report → NEEDS DECISION; never cancel an IRN the test did not create', { tag: ['@TC_GST_013', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_013', verifiedOn: '2026-11-18', createsData: false });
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
