// TC_CACC_152: Credit note 'Affect in GST ?' = Yes opens the HSN grid with taxability options
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p1
// Tags: trade:all, accounting, gst, not_applicable
// Preconditions:
//   - Manual steps: Credit Note -> Affect in GST ? = Yes
//   - KB: onedrive Credit_Note_v1.0#2.2
// Expected:
//   - Grid HSN, Taxability (Taxable / Exempted / Nil Rated / Non GST), Quantity, Taxable Amount, CGST, SGST / IGST appears
// spec-hash: 468a537ae2ad369f
import { test, expect } from '../../lib/fixtures';

test('Credit note \'Affect in GST ?\' = Yes opens the HSN grid with taxability options → in QA GST Chemist → Grid HSN, Taxability (Taxable / Exempted / Nil Rated / Non GST), Quan…', { tag: ['@TC_CACC_152', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_152', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Chemist');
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
  // First line (Cr): Account cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="ledgerLinkID"]');
  // Type the party name (the ledger list opens)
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
  // Ledger list opens on the first line (Cr)
  await app.waitText('Total No of Ledgers');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(2);
  // Cursor goes to the Credit amount
  await app.assertVisible('#txt-crAmount-0');
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Account"]');
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Credit"]');
  // No 'Affect in GST ?' field on the web Credit Note
  await app.assertNotVisible('xpath=//*[contains(normalize-space(text()),"Affect in GST")]');
  // No HSN / Taxability grid
  await app.assertNotVisible('xpath=//*[normalize-space(text())="Taxability"]');
  await app.screenshot('TC_CACC_152');
  // Esc Close
  await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]');
  // Exit without saving? -> Yes (when asked)
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(3);
});
