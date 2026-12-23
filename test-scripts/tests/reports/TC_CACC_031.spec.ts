// TC_CACC_031: Sale Register taxable value equals GSTR-1 total taxable value for the same month
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: reports   Priority: p1
// Tags: trade:all, reports, gst, reconcile, passed
// Preconditions:
//   - Manual steps: Sale Register for a month; GSTR-1 for the same month
//   - KB: support:cluster:gst_einvoice:gstr:2 (GSTR-1 and sale register taxable value mismatch complaints)
// Expected:
//   - Taxable value in the Sale Register equals the sum of taxable sales across GSTR-1 B2B + B2C sections (minus credit notes when the register excludes them)
// spec-hash: 0273ef8635a87486
import { test, expect } from '../../lib/fixtures';

test('Sale Register taxable value equals GSTR-1 total taxable value for the same month → in QA GST Computer Hardware → Taxable value in the Sale Register equals the sum of taxable sales ac…', { tag: ['@TC_CACC_031', '@p1', '@reports'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_031', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA GST Computer Hardware');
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
  await app.sleep(1);
  // B2B taxable
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"Taxable")]]//div[@col-id="TaxableValue"]', 'b2b');
  // B2C(Small) taxable
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"B2C(Small)")]]//div[@col-id="TaxableValue"]', 'b2cs');
  // B2C(Large) taxable
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"B2C(Large)")]]//div[@col-id="TaxableValue"]', 'b2cl');
  // Credit notes (unregistered) taxable
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"Unregistered")]]//div[@col-id="TaxableValue"]', 'cdnur');
  // HSN/SAC Summary taxable = B2B + B2C - credit notes
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"HSN/SAC")]]//div[@col-id="TaxableValue"]', 'hsn');
  // No registered credit notes this month (so CDNUR is the only CDN row)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"Notes(Registered)")]]//div[@col-id="TaxableValue"][normalize-space()="0.00"]');
  await app.screenshot('TC_CACC_031_gstr1');
  await app.press('Alt+h');
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Register
  await app.fill('input[placeholder="Type to search"]', 'Register', { insideModal: true });
  await app.sleep(2);
  // Open Inventory Report / Sales Reports / Sales - Register(All)
  await app.click('xpath=//p[normalize-space()="Inventory Report / Sales Reports / Sales - Register(All)"]', { insideModal: true });
  await app.waitText('Monthly Balance');
  await app.sleep(3);
  // November net (Credit - Debit) = GSTR-1 HSN/SAC total taxable (register shows whole rupees)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Month"][normalize-space()="November"]]//div[@col-id="Monthly"][starts-with(translate(normalize-space(.),",",""), concat(substring-before("{ctx.hsn}","."), " "))]');
  // Register Debit (returns) = GSTR-1 credit notes taxable
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Month"][normalize-space()="November"]]//div[@col-id="Debit"][translate(normalize-space(.),",","")=substring-before("{ctx.cdnur}",".")]');
  await app.screenshot('TC_CACC_031');
  await app.press('Alt+h');
  await app.sleep(2);
});
