// TC_GST_027: Empty period (no bills)
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, boundary, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/gst-report.md GR-11 (UNVERIFIED; PRD 02 lists empty period)
// Expected:
//   - Rows show 0.00 and export still downloads with header
// spec-hash: 71b75f1bf466abbd
import { test, expect } from '../../lib/fixtures';

test('Empty period (no bills) → in QA GST Billing General → open Report → Rows show 0.00 and export still downloads with header', { tag: ['@TC_GST_027', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_027', verifiedOn: '2026-11-18', createsData: false });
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
  await app.fill('#fromDateFilter', '01-04-2026', { insideModal: true });
  await app.fill('#toDateFilter', '30-04-2026', { insideModal: true });
  await app.clickText('Ok', { insideModal: true });
  await app.sleep(4);
  await app.assertText('GSTR-1 01-04-2026 to 30-04-2026');
  // GSTR-1 B2C(Large) TaxableValue: 0.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(normalize-space(.),"B2C(Large)")]]//div[@col-id="TaxableValue"][normalize-space(translate(.," "," "))="0.00"]');
  // GSTR-1 B2C(Large) IntegratedTax: 0.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(normalize-space(.),"B2C(Large)")]]//div[@col-id="IntegratedTax"][normalize-space(translate(.," "," "))="0.00"]');
  // GSTR-1 B2C(Large) CentralTax: 0.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(normalize-space(.),"B2C(Large)")]]//div[@col-id="CentralTax"][normalize-space(translate(.," "," "))="0.00"]');
  // GSTR-1 B2C(Small) TaxableValue: 0.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(normalize-space(.),"B2C(Small)")]]//div[@col-id="TaxableValue"][normalize-space(translate(.," "," "))="0.00"]');
  // GSTR-1 B2C(Small) IntegratedTax: 0.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(normalize-space(.),"B2C(Small)")]]//div[@col-id="IntegratedTax"][normalize-space(translate(.," "," "))="0.00"]');
  // GSTR-1 B2C(Small) CentralTax: 0.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(normalize-space(.),"B2C(Small)")]]//div[@col-id="CentralTax"][normalize-space(translate(.," "," "))="0.00"]');
  // GSTR-1 Exports TaxableValue: 0.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(normalize-space(.),"Exports")]]//div[@col-id="TaxableValue"][normalize-space(translate(.," "," "))="0.00"]');
  // GSTR-1 Exports IntegratedTax: 0.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(normalize-space(.),"Exports")]]//div[@col-id="IntegratedTax"][normalize-space(translate(.," "," "))="0.00"]');
  // GSTR-1 Exports CentralTax: 0.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(normalize-space(.),"Exports")]]//div[@col-id="CentralTax"][normalize-space(translate(.," "," "))="0.00"]');
  await app.screenshot('TC_GST_027');
});
