// TC_SALE_347: Party ledger form: GSTIN with bad format (e.g. 15 chars, wrong pattern)
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, negative, trade:garment, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/sales-invoice.md SI-17 (UNVERIFIED (ledger form not yet opened by me), CODE GSTINValidation.cs; use DataFactory invalid-format value)
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - Bad-format GSTIN: field marked invalid (red ! icon) and saving shows Invalid GSTNo; the ledger is not saved
// Destructive: yes
// spec-hash: e3a0a0c1475cd3f0
import { test, expect } from '../../lib/fixtures';

test('Party ledger form: GSTIN with bad format (e.g. 15 chars, wrong pattern) → in QA Garment → pick QA_Party_GSTBad → save → Bad-format GSTIN: field marked invalid (red ! icon) and saving shows…', { tag: ['@TC_SALE_347', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_347', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Create ledger
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(3);
  // Party name (not saved)
  await app.fill('#txtlegername', 'QA_Party_GSTBad');
  // Station
  await app.fill('#ddlstation', 'Others');
  await app.sleep(2);
  // Pick Others
  await app.click('xpath=//*[@role="listbox"]//*[@role="option" and normalize-space()="Others"]', { note: 'Pick Others' });
  // Mobile (required)
  await app.fill('#txtMobile', '{{mobile}}', { saveAs: 'mob_1' });
  // Ledger Type Registered shows GSTIN
  await app.select('#ddlLedgerType', 'Registered');
  // Bad format: 14 characters
  await app.fill('#txtGSTNo', '07ABCDE1234F1Z');
  await app.press('Tab', { target: '#txtGSTNo' });
  await app.sleep(1);
  // GSTIN field is marked invalid (red ! icon)
  await app.assertVisible('xpath=//input[@id="txtGSTNo" and contains(@class,"ng-invalid")]');
  // Try to save
  await app.press('F10');
  // Message: Invalid GSTNo
  await app.waitText('Invalid GSTNo');
  await app.screenshot('TC_SALE_347');
  // Not saved: still on Create Party
  await app.assertVisible('#txtGSTNo');
  // Clear the form (nothing saved)
  await app.press('F9');
  await app.sleep(2);
  // Close Create Party
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(3);
});
