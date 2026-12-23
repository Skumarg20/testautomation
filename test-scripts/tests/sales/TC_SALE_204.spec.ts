// TC_SALE_204: Last Bill Setting Checks According Ledger Wise
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-045 (Sale checklist row 45)
//   - Group: Settings toggles
//   - Needs: changes tenant settings, xdist group
//   - Control Room: Last 5 details showing on right side party wise (set Yes in the steps, restored to No)
//   - Party QA_Party_Debtor with saved bills
// Expected:
//   - With Last 5 details showing on right side party wise = Yes, choosing a party in a sale bill shows its last bills (Previous Bills, Last Visit On) on the right; with No they are not shown
// Destructive: yes
// spec-hash: 2fbc9cfbd7868e4b
import { test, expect } from '../../lib/fixtures';

test('Last Bill Setting Checks According Ledger Wise → in QA Automobile → set Last 5 details showing on right side party w… → With Last 5 details showing on right side party wise = Yes, choosing…', { tag: ['@TC_SALE_204', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_204', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Automobile');
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  // Control Room: Last 5 details showing on right side party wise = Yes
  await app.setSetting('Last 5 details showing on right side party wise = Yes');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('P');
  await app.sleep(3);
  // QA_Party_Debtor (has saved bills)
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and contains(.,"QA_Party_Debtor")]', { insideModal: true });
  await app.sleep(1);
  // Pick it
  await app.press('Enter', { note: 'Pick it' });
  await app.sleep(4);
  // Right side panel (closes the item list if it opened)
  await app.click('xpath=//*[normalize-space()="Previous Bills"]');
  await app.sleep(1);
  // Party panel: Last Visit On
  await app.assertVisible('xpath=//*[normalize-space()="Last Visit On"]');
  // Previous Bills lists the party's bill numbers
  await app.assertVisible('xpath=(//*[normalize-space()="Previous Bills"]/following::*[string-length(normalize-space())=7 and translate(normalize-space(),"0123456789","")=""])[1]');
  await app.screenshot('TC_SALE_204_8808_on');
  // Leave the bill (Alt+H)
  await app.press('Alt+H');
  await app.waitText('Transaction data will be loss');
  // Yes: close without saving
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('Net Sale');
  // Setting No (as it was)
  await app.setSetting('Last 5 details showing on right side party wise = No');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('P');
  await app.sleep(3);
  // QA_Party_Debtor (has saved bills)
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and contains(.,"QA_Party_Debtor")]', { insideModal: true });
  await app.sleep(1);
  // Pick it
  await app.press('Enter', { note: 'Pick it' });
  await app.sleep(4);
  // With No, the party panel is not shown
  await app.assertNotVisible('xpath=//*[normalize-space()="Previous Bills"]');
  await app.screenshot('TC_SALE_204_8808_off');
  // Click the Party Name label (closes the item list if open)
  await app.click('xpath=//label[normalize-space()="Party Name"] | //*[normalize-space()="Party Name" and not(*)]');
  await app.sleep(1);
  // Leave the bill (Alt+H)
  await app.press('Alt+H');
  await app.waitText('Transaction data will be loss');
  // Yes: close without saving
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('Net Sale');
});
