// TC_SALE_198: ask party in retail billing-ask on spacebar
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-199 (Ajay row 199)
//   - Group: Settings toggles
//   - Manual steps: enable setting to ask on spacebar->open bill
//   - Needs: changes tenant settings, xdist group
//   - Ask Party in Retail Billing #1 (sale bill) = Ask on Spacebar; steps set it and put it back to Don't Ask
// Expected:
//   - party should be selected by default and pressing space should open list
// Destructive: yes
// spec-hash: cfa82a222d11efb3
import { test, expect } from '../../lib/fixtures';

test('ask party in retail billing-ask on spacebar → in QA Grocery → set Ask Party in Retail Billing #1 = Ask on Spac… → party should be selected by default and pressing space should open li…', { tag: ['@TC_SALE_198', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_198', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Grocery');
  // Sale bill: ask party on spacebar
  await app.setSetting('Ask Party in Retail Billing #1 = Ask on Spacebar');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Party selected by default
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Cursor waits on Party Name
  await app.assertVisible('[formcontrolname="ledgerName"]:focus');
  // No party list until Space
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Select Party")]');
  // Space opens the party list
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Space opens the party list' });
  await app.waitText('Select Party');
  await app.assertVisible('xpath=//ngb-modal-window//*[contains(normalize-space(),"QA_Party_Debtor")]');
  await app.screenshot('TC_SALE_198');
  // Close the list
  await app.press('Escape');
  await app.sleep(1);
  // Leave the unsaved bill
  await app.press('Alt+h');
  // Transaction data will be loss? Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  // Put the setting back
  await app.setSetting('Ask Party in Retail Billing #1 = Don\'t Ask');
});
