// TC_SALE_207: Check Ask Party in Retail Billing (Ask/Don’t Ask/Ask on SpaceBar) ensure that they are working under all these conditions
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-057 (Sale checklist row 57)
//   - Group: Settings toggles
//   - Needs: changes tenant settings, xdist group
// Expected:
//   - Don't Ask: Cash Account is preset and the cursor goes to Product; Ask: the Select Party list opens when the bill opens; Ask on Spacebar: Cash Account preset, cursor on Party Name, Space opens Select Party
// Destructive: yes
// spec-hash: 3c89a27c65b594b0
import { test, expect } from '../../lib/fixtures';

test('Check Ask Party in Retail Billing (Ask/Don’t Ask/Ask on SpaceBar) ensure that t… → in QA Grocery → Don\'t Ask: Cash Account is preset and the cursor goes to Product; Ask…', { tag: ['@TC_SALE_207', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_207', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Grocery');
  // 1) Don't Ask
  await app.setSetting('Ask Party in Retail Billing #1 = Don\'t Ask');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // No party list
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Select Party")]');
  // Cash Account by default
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Cursor goes straight to Product
  await app.assertVisible('#txt-itemLinkID-0:focus');
  await app.screenshot('TC_SALE_207_dont_ask');
  // Leave the unsaved bill
  await app.press('Alt+h');
  // Transaction data will be loss? Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  // 2) Ask
  await app.setSetting('Ask Party in Retail Billing #1 = Ask');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Party list opens by itself
  await app.waitText('Select Party');
  await app.screenshot('TC_SALE_207_ask');
  // Close the list
  await app.press('Escape');
  await app.sleep(1);
  // Leave the unsaved bill
  await app.press('Alt+h');
  // Transaction data will be loss? Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  // 3) Ask on Spacebar
  await app.setSetting('Ask Party in Retail Billing #1 = Ask on Spacebar');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // No list until Space
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Select Party")]');
  // Cursor waits on Party Name
  await app.assertVisible('[formcontrolname="ledgerName"]:focus');
  await app.press('Space', { target: '[formcontrolname="ledgerName"]' });
  // Space opens the party list
  await app.waitText('Select Party', { note: 'Space opens the party list' });
  await app.screenshot('TC_SALE_207_space');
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
