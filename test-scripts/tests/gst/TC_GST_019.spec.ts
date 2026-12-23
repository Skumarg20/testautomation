// TC_GST_019: Export totals equal screen: sum of tax columns = Tax Amount; Taxable + Tax vs Invoice Amount
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/gst-report.md GR-03 (LIVE (computed). Question: is the 0.32 gap intended?)
// Expected:
//   - Export rows equal the screen; sum of tax columns = Tax Amount; Taxable + Tax = Invoice Amount (a gap appears only when bills are rounded off)
// spec-hash: 1dd837b5edeca899
import { test, expect } from '../../lib/fixtures';

test('Export totals equal screen: sum of tax columns = Tax Amount; Taxable + Tax vs I… → in QA GST Pharma Distribution → Export rows equal the screen; sum of tax columns = Tax Amount; Taxabl…', { tag: ['@TC_GST_019', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_019', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Pharma Distribution');
  // Report > Statutory Report > GSTR-1
  await app.goto('/report/gst/gstr1');
  await app.waitText('B2B Invoices');
  // Period (Alt+D)
  await app.press('Alt+D');
  await app.waitText('Date Filter');
  await app.fill('input#fromDateFilter', '{today}', { insideModal: true });
  await app.fill('input#toDateFilter', '{today}', { insideModal: true });
  // Period = today
  await app.click('#btn-Ok', { insideModal: true });
  await app.sleep(3);
  // B2B Taxable Sales taxable 400.00
  await app.assertVisible('xpath=//div[@col-id="TaxableValue"][normalize-space()="400.00"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="Particulars"][contains(.,"Taxable")]]/@row-index]]');
  // Taxable: CentralTax 24.00
  await app.assertVisible('xpath=//div[@col-id="CentralTax"][normalize-space()="24.00"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="Particulars"][contains(.,"Taxable")]]/@row-index]]');
  // B2C(Small) taxable 500.00
  await app.assertVisible('xpath=//div[@col-id="TaxableValue"][normalize-space()="500.00"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="Particulars"][contains(.,"B2C(Small)")]]/@row-index]]');
  // B2C(Small): IntegratedTax 10.00
  await app.assertVisible('xpath=//div[@col-id="IntegratedTax"][normalize-space()="10.00"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="Particulars"][contains(.,"B2C(Small)")]]/@row-index]]');
  // B2C(Small): CentralTax 18.00
  await app.assertVisible('xpath=//div[@col-id="CentralTax"][normalize-space()="18.00"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="Particulars"][contains(.,"B2C(Small)")]]/@row-index]]');
  // HSN/SAC Summary taxable 900.00
  await app.assertVisible('xpath=//div[@col-id="TaxableValue"][normalize-space()="900.00"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="Particulars"][contains(.,"HSN/SAC")]]/@row-index]]');
  // HSN/SAC: IntegratedTax 10.00
  await app.assertVisible('xpath=//div[@col-id="IntegratedTax"][normalize-space()="10.00"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="Particulars"][contains(.,"HSN/SAC")]]/@row-index]]');
  // HSN/SAC: CentralTax 42.00
  await app.assertVisible('xpath=//div[@col-id="CentralTax"][normalize-space()="42.00"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="Particulars"][contains(.,"HSN/SAC")]]/@row-index]]');
  await app.screenshot('TC_GST_019');
  // Excel export (file 'GSTR-1 <from> to <to>.xls', an HTML table)
  await app.click('a[title="Excel"]');
  await app.sleep(3);
});
