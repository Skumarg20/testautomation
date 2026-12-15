// TC_SALE_202: Check when enter on bill date focus should be on multi-series window if enable else on ledger list
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-006 (Sale checklist row 6)
//   - Group: Settings toggles
//   - Needs: changes tenant settings, xdist group
//   - Setting: Multi Series = No (company default)
// Expected:
//   - Multi series off: Enter on the bill date moves the cursor to the party (ledger) field and the ledger list opens
//   - Multi series on: Enter on the bill date opens the series window (not checked here)
// spec-hash: bbb7aea2910113bd
import { test, expect } from '../../lib/fixtures';

test('Check when enter on bill date focus should be on multi-series window if enable… → in QA Computer Hardware → Multi series off: Enter on the bill date moves the cursor to the part…', { tag: ['@TC_SALE_202', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_202', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Computer Hardware', { preconds: ['Multi Series = No'] });
  // Precondition: Multi Series = No
  await app.ensureSetting('Multi Series = No', { optionalEnv: true });
  // Multi series is off in this company
  await app.ensureSetting('Multi Series = No');
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)
  await app.sleep(4, { note: 'Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)' });
  // Closes the opening popups; the bill has a Party field
  await app.expectField('party');
  // Open the party list
  await app.click('[formcontrolname="ledgerName"]', { note: 'Open the party list' });
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.clickText('QA_Party_Debtor', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  // Cursor moves to the first Product cell (the item list may open by itself)
  await app.sleep(3);
  // Put the cursor on the bill Date (closes the item list if it opened)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // No party list open now
  await app.assertNotVisible('xpath=//div[contains(@class,"modal")]//*[normalize-space()="Select Party"]');
  await app.sleep(1);
  // Enter on the bill date
  await app.press('Enter');
  await app.sleep(2);
  // No series window (multi series off)
  await app.assertNotVisible('xpath=//div[contains(@class,"modal")]//*[contains(normalize-space(),"Series")]');
  // Type a party name: the cursor is on the Party (ledger) field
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
  // The ledger (party) list opens with the typed text
  await app.waitText('Select Party');
  await app.assertVisible('xpath=//div[contains(@class,"modal")]//*[normalize-space()="Select Party"]');
  await app.sleep(2);
  await app.assertVisible('xpath=//div[contains(@class,"modal")]//*[normalize-space()="QA_Party_Debtor"]');
  await app.screenshot('TC_SALE_202');
  // Close the party list
  await app.press('Escape');
  await app.sleep(2);
  // Close the bill without saving
  await app.press('Escape');
  await app.waitText('exit this voucher without saving');
  await app.clickText('Yes', { insideModal: true });
  await app.sleep(2);
});
