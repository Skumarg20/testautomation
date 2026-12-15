// TC_SALE_199: ask sale type at time of billing -yes
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-220 (Ajay row 220)
//   - Group: Settings toggles
//   - Manual steps: select yes for sale type
//   - Needs: changes tenant settings, xdist group
//   - Settings: Control Room > Sale > Ask Sale Type at the time of Billing? = Yes (steps set it and put it back to No)
// Expected:
//   - sale type should appear in the header
// Destructive: yes
// spec-hash: 959d305f5e661e99
import { test, expect } from '../../lib/fixtures';

test('ask sale type at time of billing -yes → in QA Automobile → set Ask Sale Type at the time of Billing? #1 = Y… → open Sale Bill → sale type should appear in the header', { tag: ['@TC_SALE_199', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_199', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Automobile', { preconds: ['Ask Sale Type at the time of Billing? = Yes'] });
  // Precondition: Ask Sale Type at the time of Billing? = Yes
  await app.ensureSetting('Ask Sale Type at the time of Billing? = Yes', { optionalEnv: true });
  // Sale: Ask Sale Type at the time of Billing? = Yes
  await app.setSetting('Ask Sale Type at the time of Billing? #1 = Yes');
  await app.openScreen('sale_bill');
  // Party window opens on a new bill
  await app.waitText('Select Party');
  await app.sleep(2);
  // Take the first party (Cash Account)
  await app.press('Enter');
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Type (sale type) field is in the header
  await app.assertVisible('[formcontrolname="billTypeName"]');
  // Default sale type Item wise
  await app.assertValue('[formcontrolname="billTypeName"]', 'Item wise');
  // Cursor stops on the sale type after the party
  await app.assertVisible('[formcontrolname="billTypeName"]:focus');
  // Open the sale type list
  await app.press('Space');
  await app.waitText('Sale Master');
  await app.assertText('GST Sale - 12%');
  await app.screenshot('TC_SALE_199_8808');
  // Close the sale type list
  await app.press('Escape');
  await app.sleep(1);
  // Close the bill
  await app.press('Escape');
  await app.sleep(2);
  // Exit without saving
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('Net Sale');
  // Put the setting back
  await app.setSetting('Ask Sale Type at the time of Billing? #1 = No');
});
