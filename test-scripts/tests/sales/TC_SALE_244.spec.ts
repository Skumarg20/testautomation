// TC_SALE_244: Check search party is working fine and make sure api call should be limited
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-010 (Sale checklist row 10)
//   - Group: General
//   - Needs: any trade
//   - Ask Party in Retail Billing #1 = Ask on Spacebar (steps set it and put Don't Ask back)
//   - API-call count was checked in /py (page request listener); Studio has no step action to count requests
// Expected:
//   - Typing in Select Party filters to the matching party (QA_Par -> QA_Party_Debtor first); the ledger list API is called once per typing burst, not once per key
// Destructive: yes
// spec-hash: 1c834ff05bb82656
import { test, expect } from '../../lib/fixtures';

test('Check search party is working fine and make sure api call should be limited → in QA Grocery → Typing in Select Party filters to the matching party (QA_Par -> QA_Pa…', { tag: ['@TC_SALE_244', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_244', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Grocery');
  // With Don't Ask the party list cannot be opened
  await app.setSetting('Ask Party in Retail Billing #1 = Ask on Spacebar');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  // Open the party list
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open the party list' });
  await app.waitText('Select Party');
  await app.sleep(2);
  // Search part of the name
  await app.fill('input#SearchBox', 'QA_Par', { insideModal: true });
  await app.sleep(3);
  // Match is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"][contains(.,"QA_Party_Debtor")]');
  await app.screenshot('TC_SALE_244');
  // Pick it
  await app.press('Enter', { target: 'input#SearchBox', note: 'Pick it' });
  await app.sleep(2);
  // Party filled
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Leave the unsaved bill
  await app.press('Alt+h');
  // Transaction data will be loss? Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  // Put the setting back
  await app.setSetting('Ask Party in Retail Billing #1 = Don\'t Ask');
});
