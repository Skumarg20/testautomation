// TC_SALE_346: Save with no party / no item
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, negative, trade:garment, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/sales-invoice.md SI-16 (question)
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - No item: message Please Select Minimum One Item! and the bill is not saved
//   - No party: not possible; Party Name defaults to Cash Account and clearing it opens Select Party (value stays Cash Account)
// Destructive: yes
// spec-hash: 814305ed740273e6
import { test, expect } from '../../lib/fixtures';

test('Save with no party / no item → in QA Garment → open Sale Bill → save → No item: message Please Select Minimum One Item! and the bill is not…', { tag: ['@TC_SALE_346', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_346', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Save with no item
  await app.press('F10');
  // Message: Please Select Minimum One Item!
  await app.waitText('Please Select Minimum One Item!', { note: 'Message: Please Select Minimum One Item!' });
  await app.screenshot('TC_SALE_346');
  // Bill is not saved; still on the new bill
  await app.assertText('Sale Bill 1');
  // Party Name (Cash Account by default)
  await app.click('[formcontrolname="ledgerName"]');
  // Try to clear the party
  await app.press('Backspace', { target: '[formcontrolname="ledgerName"]' });
  // The party list opens instead of leaving the party empty
  await app.waitText('Select Party');
  // Party cannot be blank; it stays Cash Account
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Close the party list
  await app.press('Escape');
  await app.sleep(1);
  // Leave the bill
  await app.press('Alt+h');
  await app.sleep(3);
});
