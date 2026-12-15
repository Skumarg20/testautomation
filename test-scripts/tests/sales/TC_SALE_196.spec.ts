// TC_SALE_196: ask party in retail billing-ask
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-197 (Ajay row 197)
//   - Group: Settings toggles
//   - Manual steps: enable setting to ask->open bill
//   - Needs: changes tenant settings, xdist group
//   - Settings: Sale BackDate Billing = No (set by the steps), Ask Party in Retail Billing #1 toggled Don't Ask -> Ask (original: Ask)
// Expected:
//   - party selection window shpuld appear
// Destructive: yes
// spec-hash: 6b7b3e82e06131e8
import { test, expect } from '../../lib/fixtures';

test('ask party in retail billing-ask → in QA Pharma Distribution → set Sale BackDate Billing = No → set Ask Party in Retail Billing #1 = Don\'t Ask → open Dashboard → party selection window shpuld appear', { tag: ['@TC_SALE_196', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_196', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Pharma Distribution');
  // New bill opens on the party, not on the date
  await app.setSetting('Sale BackDate Billing = No');
  // Sale bill setting (the 1st 'Ask Party in Retail Billing' row)
  await app.setSetting('Ask Party in Retail Billing #1 = Don\'t Ask');
  await app.openScreen('dashboard');
  // Shortcut: Sale Bill
  await app.press('Alt+N');
  await app.waitText('Bill No.');
  await app.sleep(4);
  // Don't Ask: party is Cash Account
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // No party window
  await app.assertNoText('Select Party');
  // Back to the dashboard
  await app.press('Alt+H');
  // Transaction data will be loss: Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  await app.setSetting('Ask Party in Retail Billing #1 = Ask');
  await app.openScreen('dashboard');
  // Shortcut: Sale Bill
  await app.press('Alt+N');
  await app.waitText('Bill No.');
  // Ask: the party selection window appears
  await app.waitText('Select Party');
  // Party list in the window
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]');
  await app.screenshot('TC_SALE_196');
  // Close the party window
  await app.press('Escape');
  await app.sleep(1);
  // Back to the dashboard
  await app.press('Alt+H');
  // Transaction data will be loss: Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
});
