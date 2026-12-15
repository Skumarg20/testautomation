// TC_GST_035: Another company data absent
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, trade:all, app_defect
// Preconditions:
//   - Source: ai-projects e2e/scenarios/gst-report.md GR-19 (skip with reason)
//   - Data: QA GST Pharma Distribution has a sale today (B2C), QA GST Grocery has none
// Expected:
//   - After a company switch, GSTR-1 shows only the open company data (no figures of the previous company)
// Known issue: yes
// spec-hash: 6376a936a791e7a7
import { test, expect } from '../../lib/fixtures';

test('Another company data absent → in QA GST Grocery → in QA GST Pharma Distribution → After a company switch, GSTR-1 shows only the open company data (no f…', { tag: ['@TC_GST_035', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_035', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Grocery');
  await app.press('Alt+H');
  // Fresh page load in QA GST Grocery
  await app.reload();
  await app.sleep(8);
  await app.press('Alt+H');
  await app.sleep(2);
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open GSTR-1
  await app.clickText('GSTR-1', { exact: true });
  await app.waitText('B2B Invoices');
  await app.sleep(4);
  // Grocery HSN/SAC taxable, default period (fresh load)
  await app.readValue('xpath=//div[@col-id="TaxableValue"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="Particulars"][contains(.,"HSN/SAC")]]/@row-index]]', 'g0');
  // Report title with the default period
  await app.readValue('xpath=//*[starts-with(normalize-space(text()),\'GSTR-1 \')]', 't0');
  // Period (Alt+D)
  await app.press('Alt+D');
  await app.waitText('Date Filter');
  await app.fill('input#fromDateFilter', '{today}', { insideModal: true });
  await app.fill('input#toDateFilter', '{today}', { insideModal: true });
  // Period = today
  await app.click('#btn-Ok', { insideModal: true });
  await app.sleep(3);
  // Grocery HSN/SAC taxable today
  await app.readValue('xpath=//div[@col-id="TaxableValue"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="Particulars"][contains(.,"HSN/SAC")]]/@row-index]]', 'gt');
  await app.screenshot('TC_GST_035_1_grocery_fresh');
  // Switch to QA GST Pharma Distribution (sales today)
  await app.useCompany('QA GST Pharma Distribution');
  await app.press('Alt+H');
  await app.sleep(2);
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open GSTR-1
  await app.clickText('GSTR-1', { exact: true });
  await app.waitText('B2B Invoices');
  await app.sleep(4);
  // Period (Alt+D)
  await app.press('Alt+D');
  await app.waitText('Date Filter');
  await app.fill('input#fromDateFilter', '{today}', { insideModal: true });
  await app.fill('input#toDateFilter', '{today}', { insideModal: true });
  // Period = today
  await app.click('#btn-Ok', { insideModal: true });
  await app.sleep(3);
  // Pharma's today figure differs from Grocery's
  await app.assertNotVisible('xpath=//div[@col-id="TaxableValue"][normalize-space()="{ctx.gt}"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="Particulars"][contains(.,"HSN/SAC")]]/@row-index]]');
  await app.screenshot('TC_GST_035_2_pharma');
  // Switch back to QA GST Grocery
  await app.useCompany('QA GST Grocery');
  await app.press('Alt+H');
  await app.sleep(2);
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open GSTR-1
  await app.clickText('GSTR-1', { exact: true });
  await app.waitText('B2B Invoices');
  await app.sleep(4);
  await app.screenshot('TC_GST_035_3_grocery_on_open');
  // On opening (default period) Grocery GSTR-1 shows Grocery's own figure
  await app.assertVisible('xpath=//div[@col-id="TaxableValue"][normalize-space()="{ctx.g0}"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="Particulars"][contains(.,"HSN/SAC")]]/@row-index]]');
  // Period (Alt+D)
  await app.press('Alt+D');
  await app.waitText('Date Filter');
  await app.fill('input#fromDateFilter', '{today}', { insideModal: true });
  await app.fill('input#toDateFilter', '{today}', { insideModal: true });
  // Period = today
  await app.click('#btn-Ok', { insideModal: true });
  await app.sleep(3);
  await app.screenshot('TC_GST_035_4_grocery_today');
  // Period today: Grocery's own figure, not Pharma's
  await app.assertVisible('xpath=//div[@col-id="TaxableValue"][normalize-space()="{ctx.gt}"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="Particulars"][contains(.,"HSN/SAC")]]/@row-index]]');
});
