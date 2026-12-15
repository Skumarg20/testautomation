// TC_CACC_154: Credit note with 'Affect in GST ?' = No does not touch GSTR-1
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: trade:all, accounting, gst, passed
// Preconditions:
//   - Data: credit note with Affect in GST = No
//   - KB: onedrive Credit_Note_v1.0#2.2
// Expected:
//   - Web Credit Note (Accounting Trans.) has no Affect in GST field; a credit note without GST details leaves GSTR-1 CDN rows and totals unchanged
// Destructive: yes
// spec-hash: fa3f263a3700c54c
import { test, expect } from '../../lib/fixtures';

test('Credit note with \'Affect in GST ?\' = No does not touch GSTR-1 → in QA GST Billing General → save → Web Credit Note (Accounting Trans.) has no Affect in GST field; a cre…', { tag: ['@TC_CACC_154', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_154', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Billing General');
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
  // GSTR-1 (Registered): taxable value
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"(Registered)")]]//div[@col-id="TaxableValue"]', 'cdnr');
  // GSTR-1 (Unregistered): taxable value
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"(Unregistered)")]]//div[@col-id="TaxableValue"]', 'cdnur');
  // GSTR-1 HSN/SAC: taxable value
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"HSN/SAC")]]//div[@col-id="TaxableValue"]', 'hsn');
  await app.press('Alt+h');
  await app.sleep(3);
  // Mouse over the side menu (it expands)
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Side menu Accounting Trans.
  await app.click('xpath=//span[normalize-space(text())="Accounting Trans."]');
  await app.sleep(1);
  // Accounting Trans. > Credit Note
  await app.click('xpath=//a[@title="Credit Note"]', { optional: true });
  await app.sleep(2);
  // Mouse over the side menu (it expands)
  await app.hover('#lft-dropdown', { optional: true });
  // Group was closed: click it again (optional)
  await app.click('xpath=//span[normalize-space(text())="Accounting Trans."]', { optional: true });
  await app.sleep(1);
  // Link (if not opened yet)
  await app.click('xpath=//a[@title="Credit Note"]', { optional: true });
  await app.waitText('Credit Note Voucher List');
  // Create/F2: new Credit Note
  await app.press('F2');
  await app.waitText('Credit Note Voucher');
  await app.sleep(2);
  // First line (Cr): Account
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="ledgerLinkID"]');
  // Type the party
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('P');
  await app.press('a');
  await app.press('r');
  await app.press('t');
  await app.press('y');
  await app.press('_');
  await app.press('D');
  await app.waitText('Total No of Ledgers');
  await app.sleep(2);
  await app.waitText('QA_Party_Debtor');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('#txt-crAmount-0');
  // Credit 50
  await app.press('5');
  await app.press('0');
  await app.press('Enter');
  await app.waitText('Bill Adjustment');
  await app.sleep(6);
  // Save the adjustment without picking a bill
  await app.press('F10');
  await app.waitText('Amount will be transfered into Advance');
  // Proceed (advance)
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  await app.assertVisible('#txt-adjustmentAmount-0');
  // Advance 50
  await app.press('5');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('F10');
  await app.sleep(3);
  // Second line (Dr): Account
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="ledgerLinkID"]');
  // Type Sal
  await app.press('S');
  await app.press('a');
  await app.press('l');
  await app.waitText('Total No of Ledgers');
  await app.sleep(2);
  await app.sleep(2);
  // Dr Sales
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="Sales"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  // No 'Affect in GST ?' on the web Credit Note: a plain note has no GST part
  await app.assertNotVisible('xpath=//*[contains(normalize-space(text()),"Affect in GST")]');
  // Save the Credit Note
  await app.press('F10');
  // Print window = saved
  await app.waitText('Select Format');
  await app.screenshot('TC_CACC_154_cn');
  // Close the print window
  await app.press('Escape');
  await app.sleep(3);
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Close the next empty note
  await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, insideModal: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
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
  // GSTR-1 (Registered) unchanged
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"(Registered)")]]//div[@col-id="TaxableValue"][normalize-space()="{ctx.cdnr}"]');
  // GSTR-1 (Unregistered) unchanged
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"(Unregistered)")]]//div[@col-id="TaxableValue"][normalize-space()="{ctx.cdnur}"]');
  // GSTR-1 HSN/SAC unchanged
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"HSN/SAC")]]//div[@col-id="TaxableValue"][normalize-space()="{ctx.hsn}"]');
  await app.screenshot('TC_CACC_154');
});
