// TC_SALE_183: Backdated billing not allowed
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-152 (Ajay row 152)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: Disable backdated billing → enter old date
//   - Needs: changes tenant settings, xdist group
// Expected:
//   - Bill should not save
// Destructive: yes
// spec-hash: 8158ba4e00795317
import { test, expect } from '../../lib/fixtures';

test('Backdated billing not allowed → in QA Grocery → set Sale BackDate Billing = No → save → Bill should not save', { tag: ['@TC_SALE_183', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_183', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Grocery');
  // Backdated billing switched off
  await app.setSetting('Sale BackDate Billing = No');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Bill Date
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.press('Control+a', { target: 'xpath=//input[contains(@class,"mydate")]' });
  // Yesterday
  await app.fill('xpath=//input[contains(@class,"mydate")]', '{today-1}');
  await app.press('Enter', { target: 'xpath=//input[contains(@class,"mydate")]' });
  // App refuses the old date; cursor stays on Date
  await app.waitText('Back Date Billing Not Allowed');
  await app.screenshot('TC_SALE_183');
  // Try to save
  await app.press('F10');
  await app.sleep(3);
  // Nothing is saved
  await app.assertNoText('Saved Successfully');
  // Leave the unsaved bill
  await app.press('Alt+h');
  // Transaction data will be loss? Yes
  await app.click('#btnYes', { insideModal: true });
});
