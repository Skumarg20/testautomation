// TC_CACC_064: HSN summary total taxable equals GSTR-1 total taxable value (MB-034527)
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p1
// Tags: trade:all, gst, hsn, reconcile, regression, passed
// Preconditions:
//   - Manual steps: GSTR-1 for a quarter -> GST Summary -> HSN Summary
//   - KB: jira:MBC-14280, support:MB-34527
// Expected:
//   - HSN/SAC Summary total taxable = B2B + B2C(Large) + B2C(Small) + Exports + Nil rated/Exempted (8A-8D) - credit notes (registered + unregistered) of GSTR-1 for the period
// spec-hash: 21e32364986d28dd
import { test, expect } from '../../lib/fixtures';

test('HSN summary total taxable equals GSTR-1 total taxable value (MB-034527) → in QA GST Billing General → HSN/SAC Summary total taxable = B2B + B2C(Large) + B2C(Small) + Expor…', { tag: ['@TC_CACC_064', '@p1', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_064', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+h');
  await app.sleep(3);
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
  // The month has sales (HSN/SAC Summary taxable > 0)
  await app.assertVisible('//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"HSN/SAC")]]//div[@col-id="TaxableValue"][number(translate(normalize-space(.),",","")) > 0]');
  // HSN/SAC Summary taxable = B2B + B2C(Large) + B2C(Small) + Exports + Nil/Exempt (8A-8D) - credit notes (registered + unregistered)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"HSN/SAC")]]//div[@col-id="TaxableValue"][round(100*number(translate(normalize-space(.),",",""))) = round(100*number(translate(normalize-space((//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"Taxable")]]//div[@col-id="TaxableValue"])[1]),",",""))) + round(100*number(translate(normalize-space((//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"B2C(Large)")]]//div[@col-id="TaxableValue"])[1]),",",""))) + round(100*number(translate(normalize-space((//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"B2C(Small)")]]//div[@col-id="TaxableValue"])[1]),",",""))) + round(100*number(translate(normalize-space((//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"6A")]]//div[@col-id="TaxableValue"])[1]),",",""))) + round(100*number(translate(normalize-space((//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"8A")]]//div[@col-id="TaxableValue"])[1]),",",""))) - round(100*number(translate(normalize-space((//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"Notes(Registered)")]]//div[@col-id="TaxableValue"])[1]),",",""))) - round(100*number(translate(normalize-space((//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"Notes(Unregistered)")]]//div[@col-id="TaxableValue"])[1]),",","")))]');
  await app.screenshot('TC_CACC_064');
  await app.press('Alt+h');
  await app.sleep(2);
});
