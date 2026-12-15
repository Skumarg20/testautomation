// TC_MSTR_062: The Create Ledger form for a non-party group shows General Info only: Ledger Name, Account Group, GST Applicable, Opening Balance; no...
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/ledger-master-crud.md GL-02 (KB onedrive_processed_data.csv#44f37361)
//   - Group: Non-party ledger (expense, income, bank, tax)
//   - Scenario: The Create Ledger form for a non-party group shows General Info only: Ledger Name, Account Group, GST Applicable, Opening Balance; no party fields
// Expected:
//   - The KB screenshot of a Forex Gain/Loss ledger shows Ledger Name, Account Group and GST Applicable (Not Applicable)
// spec-hash: 85ad9cab1343dbcc
import { test, expect } from '../../lib/fixtures';

test('The Create Ledger form for a non-party group shows General Info only: Ledger Na… → in QA GST Automobile → pick QA_Exp_Ledger → The KB screenshot of a Forex Gain/Loss ledger shows Ledger Name, Acco…', { tag: ['@TC_MSTR_062', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_062', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Automobile');
  // Ledger list
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  // Create ledger
  await app.press('F2');
  await app.waitText('GST Verification');
  await app.sleep(3);
  // Ledger Name
  await app.fill('#txtlegername', 'QA_Exp_Ledger');
  await app.click('#drpAccountGroup');
  await app.press('Control+A');
  // Account Group: Expen...
  await app.press('E');
  await app.press('x');
  await app.press('p');
  await app.press('e');
  await app.press('n');
  await app.sleep(2.5);
  // Indirect Expenses
  await app.click('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="Indirect Expenses"]');
  await app.sleep(2);
  // GST Applicability shown
  await app.assertVisible('#ddlGSTApplicability');
  await app.assertOptions('#ddlGSTApplicability', 'Applicable | Not Applicable | Non GST');
  // Default Not Applicable
  await app.assertValue('#ddlGSTApplicability', 'Not Applicable');
  // Opening Balance
  await app.assertVisible('#txtOpeningBalance', { note: 'Opening Balance' });
  // No party fields: Mobile
  await app.assertNotVisible('#txtMobile');
  // No State
  await app.assertNotVisible('#ddlStateLinkID');
  // No GSTIN
  await app.assertNotVisible('#txtGSTNo');
  await app.screenshot('TC_MSTR_062');
  await app.press('Escape');
});
