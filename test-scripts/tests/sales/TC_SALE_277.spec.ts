// TC_SALE_277: Check if the upload, print, email, WhatsApp, and export buttons are functioning properly
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-051 (Sale checklist row 51)
//   - Group: External send/print (WhatsApp, email, SMS, print)
//   - Needs: external service, skip or mock
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// spec-hash: fdf3006680582cb2
import { test, expect } from '../../lib/fixtures';

test('Check if the upload, print, email, WhatsApp, and export buttons are functioning… → in QA Garment', { tag: ['@TC_SALE_277', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_277', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Sale bill list
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  // Tick the second-last bill
  await app.click('xpath=(//div[@row-index][.//div[@col-id="entryNo" and normalize-space(.)!=""]])[last()-1]//span[contains(@class,"ag-selection-checkbox")]');
  // Tick the last bill
  await app.click('xpath=(//div[@row-index][.//div[@col-id="entryNo" and normalize-space(.)!=""]])[last()]//span[contains(@class,"ag-selection-checkbox")]');
  // Ticking bills shows Upload
  await app.assertVisible('#btn-Upload');
  // Print
  await app.assertVisible('#btn-Print');
  // Email
  await app.assertVisible('#btn-Email');
  // Export
  await app.assertVisible('role=button:Export');
  // Email the ticked bills
  await app.click('#btn-Email');
  await app.waitText('Email Attachment');
  await app.assertText('Select invoice attachment to send');
  // Attachment can be PDF or Excel/CSV
  await app.assertText('Excel/CSV');
  // Do not send (needs an e-mail service and a party e-mail)
  await app.clickText('Cancel', { insideModal: true });
  await app.assertNoText('Email Attachment');
  // Export options
  await app.click('xpath=//button[normalize-space(.)="Export"]/following-sibling::button[contains(@class,"dropdown-toggle")]');
  // Export as PDF
  await app.assertVisible('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//*[normalize-space(text())="PDF"]');
  // Export as Excel
  await app.assertVisible('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//*[normalize-space(text())="Excel"]');
  // Print the ticked bills
  await app.click('#btn-Print');
  await app.sleep(3);
  await app.assertText('GST Invoice List');
  await app.screenshot('TC_SALE_277');
});
