// TC_SALE_298: When party window is open make sure focus on search box and last selected party
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-008 (Sale checklist row 8)
//   - Group: Keyboard and navigation
//   - Needs: any trade
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - When the party window opens, the cursor is in the search box and the last selected party of the bill is highlighted
// spec-hash: c03d82a9fb4a095f
import { test, expect } from '../../lib/fixtures';

test('When party window is open make sure focus on search box and last selected party → in QA Garment → open Sale Bill → When the party window opens, the cursor is in the search box and the…', { tag: ['@TC_SALE_298', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_298', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // New bill on Cash Account
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  // Open the party window
  await app.press('Space', { target: '[formcontrolname="ledgerName"]' });
  await app.waitText('Select Party');
  // Type without clicking anywhere
  await app.press('Q');
  // The letter goes into the search box (focus is on search; the Space that opened the window is also there)
  await app.assertValue('xpath=//ngb-modal-window//input[@id="SearchBox"]', ' Q');
  await app.press('Backspace', { target: 'xpath=//ngb-modal-window//input[@id="SearchBox"]' });
  await app.press('Backspace', { target: 'xpath=//ngb-modal-window//input[@id="SearchBox"]' });
  // The current party (Cash Account) is highlighted
  await app.assertVisible('xpath=//ngb-modal-window//div[contains(@class,"ag-row-selected") and contains(.,"Cash Account")]');
  // Select QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and normalize-space(.)="QA_Party_Debtor"]', { insideModal: true, note: 'Select QA_Party_Debtor' });
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Open the party window again
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Space', { target: '[formcontrolname="ledgerName"]' });
  await app.waitText('Select Party');
  await app.press('Q');
  // Focus is again on the search box
  await app.assertValue('xpath=//ngb-modal-window//input[@id="SearchBox"]', ' Q');
  await app.press('Backspace', { target: 'xpath=//ngb-modal-window//input[@id="SearchBox"]' });
  await app.press('Backspace', { target: 'xpath=//ngb-modal-window//input[@id="SearchBox"]' });
  // The last selected party (QA_Party_Debtor) is highlighted
  await app.assertVisible('xpath=//ngb-modal-window//div[contains(@class,"ag-row-selected") and contains(.,"QA_Party_Debtor")]');
  await app.assertNotVisible('xpath=//ngb-modal-window//div[contains(@class,"ag-row-selected") and contains(.,"Cash Account")]');
  await app.screenshot('TC_SALE_298');
  // Close the party window (bill is not saved)
  await app.press('Escape');
});
