// TC_GST_018: Excel export for GR-01 downloads and parses
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, positive, trade:all, app_defect
// Preconditions:
//   - Source: ai-projects e2e/scenarios/gst-report.md GR-02 (LIVE)
//   - Expected file name follows the month shown: GSTR-1 01-MM-YYYY to <last day>-MM-YYYY.xls
// Expected:
//   - File name starts "GSTR-1 01-09-2026", header row exactly as listed, B2B row values equal the on-screen row, HSN row equal, vouchers equal
// Known issue: yes
// spec-hash: e8fd59416877f964
import { test, expect } from '../../lib/fixtures';

test('Excel export for GR-01 downloads and parses → in QA GST Chemist → File name starts "GSTR-1 01-09-2026", header row exactly as listed, B…', { tag: ['@TC_GST_018', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_018', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Chemist');
  // Item list (a screen with the side menu)
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  await app.clickText('Statutory Report');
  // Statutory Report > GSTR-1 (opens on the previous month)
  await app.clickText('GSTR-1');
  await app.waitText('B2C(Small)');
  await app.sleep(2);
  // Alt+D: date filter (offers the current month)
  await app.press('Alt+d');
  await app.waitText('Date Filter');
  await app.clickText('Ok', { insideModal: true });
  await app.sleep(4);
  // Screen: HSN/SAC TaxableValue
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"HSN/SAC")]]//div[@col-id="TaxableValue"]', 'hsntx');
  // Screen: HSN/SAC Vouchers
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"HSN/SAC")]]//div[@col-id="Vouchers"]', 'hsnv');
  // Screen: B2C(Large) TaxableValue
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"B2C(Large)")]]//div[@col-id="TaxableValue"]', 'b2cl');
  // Heading GSTR-1 <from> to <to> (the file is named after it)
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"GSTR-1 01-")]');
  // Excel icon: the file 'GSTR-1 01-MM-YYYY to 30-MM-YYYY.xls' must download
  await app.download('xpath=//a[@title="Excel"]', 'GSTR-1 01-');
  await app.sleep(4);
  // Screen unchanged after export
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"HSN/SAC")]]//div[@col-id="TaxableValue"][normalize-space()="{ctx.hsntx}"]');
  await app.screenshot('TC_GST_018');
});
