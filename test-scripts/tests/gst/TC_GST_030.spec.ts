// TC_GST_030: From later than To in Date Filter
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, negative, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/gst-report.md GR-14 (question)
// Expected:
//   - Date Filter From later than To: message "Please Select Valid To Date!" and the period is not applied
// spec-hash: b2750a155870b0a1
import { test, expect } from '../../lib/fixtures';

test('From later than To in Date Filter → in QA GST Computer Hardware → open Report → Date Filter From later than To: message "Please Select Valid To Date!…', { tag: ['@TC_GST_030', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_030', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Computer Hardware');
  await app.press('Alt+h');
  await app.sleep(3);
  await app.openScreen('report');
  await app.clickText('Statutory Report');
  await app.clickText('GSTR-1');
  await app.waitText('B2C(Small)');
  await app.sleep(2);
  await app.press('Alt+d');
  await app.waitText('Date Filter');
  await app.fill('#fromDateFilter', '30-11-2026', { insideModal: true });
  await app.fill('#toDateFilter', '01-11-2026', { insideModal: true });
  await app.clickText('Ok', { insideModal: true });
  // Validation message
  await app.waitText('Please Select Valid To Date!');
  // The Date Filter stays open
  await app.assertVisible('#fromDateFilter');
  await app.screenshot('TC_GST_030');
  await app.clickText('Close', { insideModal: true });
  await app.sleep(2);
});
