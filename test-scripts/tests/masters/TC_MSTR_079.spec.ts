// TC_MSTR_079: Save a ledger with an invalid GSTIN (14 chars, bad structure, wrong check character)
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, negative, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/masters.md MS-12 (UNVERIFIED)
//   - Group: Ledger master (customer / vendor)
// Expected:
//   - Each invalid GSTIN marks the field invalid; F10 shows Invalid GSTNo and the ledger is not saved
// Destructive: yes
// spec-hash: 13e2c59e379c09a3
import { test, expect } from '../../lib/fixtures';

test('Save a ledger with an invalid GSTIN (14 chars, bad structure, wrong check chara… → in QA GST Billing General → save → Each invalid GSTIN marks the field invalid; F10 shows Invalid GSTNo a…', { tag: ['@TC_MSTR_079', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_079', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Create ledger
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(3);
  // Party name (not saved)
  await app.fill('#txtlegername', 'QA_Party_GSTBad079');
  // Station
  await app.fill('#ddlstation', 'Others');
  await app.sleep(2);
  // Pick Others
  await app.click('xpath=//*[@role="listbox"]//*[@role="option" and normalize-space()="Others"]', { note: 'Pick Others' });
  // Mobile (required)
  await app.fill('#txtMobile', '{{mobile}}', { saveAs: 'mob_1' });
  // Ledger Type Registered shows GSTIN
  await app.select('#ddlLedgerType', 'Registered');
  await app.click('#txtGSTNo');
  await app.press('Control+a');
  // 14 characters
  await app.fill('#txtGSTNo', '09ABCDE1234F1Z');
  await app.press('Tab', { target: '#txtGSTNo' });
  await app.sleep(1);
  // GSTIN field marked invalid
  await app.assertVisible('xpath=//input[@id="txtGSTNo" and contains(@class,"ng-invalid")]');
  // Try to save
  await app.press('F10');
  // Message: Invalid GSTNo
  await app.waitText('Invalid GSTNo');
  // Not saved: still on Create Party
  await app.assertVisible('#txtGSTNo');
  await app.sleep(4);
  await app.click('#txtGSTNo');
  await app.press('Control+a');
  // Bad structure (digits where PAN letters go)
  await app.fill('#txtGSTNo', '0912345ABCDE1Z5');
  await app.press('Tab', { target: '#txtGSTNo' });
  await app.sleep(1);
  // GSTIN field marked invalid
  await app.assertVisible('xpath=//input[@id="txtGSTNo" and contains(@class,"ng-invalid")]');
  // Try to save
  await app.press('F10');
  // Message: Invalid GSTNo
  await app.waitText('Invalid GSTNo');
  // Not saved: still on Create Party
  await app.assertVisible('#txtGSTNo');
  await app.sleep(4);
  await app.click('#txtGSTNo');
  await app.press('Control+a');
  // Right structure, wrong check character (correct is 4)
  await app.fill('#txtGSTNo', '09AAACS1234A1Z5');
  await app.press('Tab', { target: '#txtGSTNo' });
  await app.sleep(1);
  // GSTIN field marked invalid
  await app.assertVisible('xpath=//input[@id="txtGSTNo" and contains(@class,"ng-invalid")]');
  // Try to save
  await app.press('F10');
  // Message: Invalid GSTNo
  await app.waitText('Invalid GSTNo');
  // Not saved: still on Create Party
  await app.assertVisible('#txtGSTNo');
  await app.sleep(4);
  await app.screenshot('TC_MSTR_079');
  await app.cleanup(async () => {
    // Clear the form (nothing saved)
    await app.press('F9');
    await app.sleep(2);
    // Close Create Party
    await app.press('Escape');
    await app.sleep(2);
    await app.press('Alt+h');
  });
  await app.sleep(3);
});
