// TC_SALE_300: After that item list window will pop up and focus should be on search box at item list
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-013 (Sale checklist row 13)
//   - Group: Keyboard and navigation
//   - Needs: any trade
// Expected:
//   - After the party is selected the item list window pops up
//   - Focus is on the item list search box (typing filters the list)
// spec-hash: 99792a918389b4d0
import { test, expect } from '../../lib/fixtures';

test('After that item list window will pop up and focus should be on search box at it… → in QA Computer Hardware → pick QA_Party_Debtor → After the party is selected the item list window pops up', { tag: ['@TC_SALE_300', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_300', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Computer Hardware');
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
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Cursor moves to the first Product cell (the item list may open by itself)
  await app.sleep(3);
  // Item list (Select Item) pops up after the party is chosen
  await app.assertVisible('input#searchItems', { note: 'Item list (Select Item) pops up after the party is chosen' });
  await app.waitText('Select Item');
  // Type without clicking anywhere
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('Z');
  await app.sleep(1);
  // The typed text went into the item list search box = focus was on it
  await app.assertValue('input#searchItems', 'QA_Item_Z');
  await app.assertVisible('xpath=//div[contains(@class,"modal")]//*[normalize-space()="QA_Item_Z045"]');
  await app.screenshot('TC_SALE_300');
  // Close the item list
  await app.press('Escape');
  await app.sleep(1);
  // Close the empty bill
  await app.press('Escape');
  await app.sleep(2);
});
