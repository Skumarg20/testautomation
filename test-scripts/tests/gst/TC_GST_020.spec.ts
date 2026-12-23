// TC_GST_020: Change period with Alt+D to 01-10-2026..31-10-2026
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/gst-report.md GR-04 (LIVE (dialog); result UNVERIFIED)
// Expected:
//   - Header title and numbers refresh; Oct has no bill unless tests create one
// spec-hash: 6545f16cea4096ef
import { test, expect } from '../../lib/fixtures';

test('Change period with Alt+D to 01-10-2026..31-10-2026 → in QA GST Billing General → open Report → Header title and numbers refresh; Oct has no bill unless tests create…', { tag: ['@TC_GST_020', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_020', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+h');
  await app.sleep(3);
  await app.openScreen('report');
  await app.clickText('Statutory Report');
  await app.clickText('GSTR-1');
  await app.waitText('B2C(Small)');
  await app.sleep(2);
  // Alt+D: date filter
  await app.press('Alt+d');
  await app.waitText('Date Filter');
  await app.fill('#fromDateFilter', '01-10-2026', { insideModal: true });
  await app.fill('#toDateFilter', '31-10-2026', { insideModal: true });
  await app.clickText('Ok', { insideModal: true });
  await app.sleep(4);
  // Header title shows the new period
  await app.assertText('GSTR-1 01-10-2026 to 31-10-2026');
  // GSTR-1 B2C(Small) TaxableValue: 0.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(normalize-space(.),"B2C(Small)")]]//div[@col-id="TaxableValue"][normalize-space(translate(.," "," "))="0.00"]');
  // GSTR-1 Taxable TaxableValue: 0.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(normalize-space(.),"Taxable")]]//div[@col-id="TaxableValue"][normalize-space(translate(.," "," "))="0.00"]');
  await app.screenshot('TC_GST_020');
});
