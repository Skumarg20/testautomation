// TC_SALE_247: While Selecting party name and product name check search bar is functioning properly
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-038 (Sale checklist row 38)
//   - Group: General
//   - Needs: any trade
// Expected:
//   - Party list search filters ledgers by the typed text
//   - Item list search filters items by the typed text
//   - A text with no match shows Not Found!
// spec-hash: b1d6a64a8b9294e2
import { test, expect } from '../../lib/fixtures';

test('While Selecting party name and product name check search bar is functioning pro… → in QA Computer Hardware → pick QA_Party_Debtor → Party list search filters ledgers by the typed text', { tag: ['@TC_SALE_247', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_247', verifiedOn: '2026-11-18', createsData: false });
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
  // Type part of the party name in the party list search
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
  await app.sleep(2);
  // Matching party is listed
  await app.assertVisible('xpath=//div[contains(@class,"modal")]//*[normalize-space()="QA_Party_Debtor"]');
  // Non-matching party is filtered out
  await app.assertNotVisible('xpath=//div[contains(@class,"modal")]//*[normalize-space()="QA_Party_163"]');
  // Pick QA_Party_Debtor
  await app.clickText('QA_Party_Debtor', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Cursor moves to the first Product cell (the item list may open by itself)
  await app.sleep(3);
  // Type part of the item name in the item list search
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('Z');
  await app.sleep(2);
  // Matching items listed
  await app.assertVisible('xpath=//div[contains(@class,"modal")]//*[normalize-space()="QA_Item_Z045"]');
  await app.assertVisible('xpath=//div[contains(@class,"modal")]//*[normalize-space()="QA_Item_Z067"]');
  await app.sleep(3);
  // Other items filtered out
  await app.assertNotVisible('xpath=//div[contains(@class,"modal")]//*[normalize-space()="QA_Item_GST5"]');
  await app.screenshot('TC_SALE_247');
  // One more letter that matches no item
  await app.press('Q');
  // Search says the text is not found
  await app.waitText('Not Found!');
  await app.press('Escape');
  await app.sleep(1);
  await app.press('Escape');
  await app.sleep(1);
  // Close the empty bill
  await app.press('Escape');
  await app.sleep(2);
});
