// TC_GST_005: Submit with B2B and CDNR unticked
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, negative, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/e-invoice.md EI-05 (LIVE (question Q-EI-3: no message shown))
// Expected:
//   - No bill listed
// spec-hash: d52fa5bdc7ae9698
import { test, expect } from '../../lib/fixtures';

test('Submit with B2B and CDNR unticked → in QA GST Chemist → open Report → No bill listed', { tag: ['@TC_GST_005', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_005', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Chemist');
  await app.openScreen('report');
  await app.clickText('Statutory Report');
  // Statutory Report > E-Invoice
  await app.clickText('E-Invoice');
  await app.waitText('E-Invoice Summary');
  await app.sleep(2);
  // B2B unticked
  await app.assertVisible('xpath=//input[@id=\'b2b\' and not(@checked)]');
  // CDNR unticked
  await app.assertVisible('xpath=//input[@id=\'cdnr\' and not(@checked)]');
  await app.click('role=button:Submit');
  await app.sleep(4);
  // Nothing pending
  await app.assertText('Pending- 0');
  // No bill listed
  await app.assertNotVisible('xpath=//div[@role=\'row\' and @row-index=\'0\']');
  await app.screenshot('TC_GST_005');
});
