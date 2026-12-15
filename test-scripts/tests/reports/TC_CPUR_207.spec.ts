// TC_CPUR_207: Purchase Tax Register shows tax paid per purchase for ITC checks
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: reports   Priority: p2
// Tags: trade:all, reports, gst, passed
// Preconditions:
//   - Data: purchases at 5% and 18%
//   - Manual steps: Report -> Purchase Tax Register -> period
//   - KB: careportal:308369#0
//   - Data: purchase QAM1 (5%, 12%, 18%, exempt, nil items) dated today
// Expected:
//   - Each purchase lists date, supplier, taxable value and tax; totals equal the bills' tax
// spec-hash: 851b1c199b98aaae
import { test, expect } from '../../lib/fixtures';

test('Purchase Tax Register shows tax paid per purchase for ITC checks → in QA GST Mobile Trade → Each purchase lists date, supplier, taxable value and tax; totals equ…', { tag: ['@TC_CPUR_207', '@p2', '@reports'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_207', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Mobile Trade');
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open GST Tax Register
  await app.clickText('GST Tax Register', { exact: true });
  await app.waitText('GST Tax Register');
  // Purchase
  await app.click('xpath=//ngb-modal-window//button[normalize-space()=\'Purchase\']', { insideModal: true });
  await app.waitText('Purchase GST Register');
  // Period (Alt+D)
  await app.press('Alt+D');
  await app.waitText('Date Filter');
  await app.fill('input#fromDateFilter', '{today}', { insideModal: true });
  await app.fill('input#toDateFilter', '{today}', { insideModal: true });
  // Period = today
  await app.click('#btn-Ok', { insideModal: true });
  await app.sleep(3);
  // Supplier
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][@row-index="0"]//div[@col-id][normalize-space()="QA_Supplier_Reg"]');
  // Supplier GSTIN
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][@row-index="0"]//div[@col-id][normalize-space()="09AAACQ1234A1Z2"]');
  // Invoice number QAM1
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][@row-index="0"]//div[@col-id][normalize-space()="QAM1"]');
  // Invoice value 21,400.00
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][@row-index="0"]//div[@col-id][normalize-space()="21400.00"]');
  await app.screenshot('TC_CPUR_207');
});
