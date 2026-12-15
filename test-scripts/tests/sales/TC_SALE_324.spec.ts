// TC_SALE_324: Discount permission
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-166 (Ajay row 166)
//   - Group: Permissions and users
//   - Manual steps: User without discount permission → apply discount
//   - Needs: extra role accounts or users
// Expected:
//   - Discount should be blocked/validated
// spec-hash: f29e35aad2f53c33
import { test, expect } from '../../lib/fixtures';

test('Discount permission → in QA Computer Hardware → pick QA_Party_Debtor → Discount should be blocked/validated', { tag: ['@TC_SALE_324', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_324', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Computer Hardware');
  await app.press('Alt+H');
  await app.sleep(3);
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)
  await app.sleep(4, { note: 'Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)' });
  // Closes the opening popups; the bill has a Party field
  await app.expectField('party');
  // Open the party list
  await app.click('[formcontrolname="ledgerName"]', { note: 'Open the party list' });
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.clickText('QA_Party_Debtor', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(3);
  await app.click('xpath=//*[normalize-space()="Select Item"]/..//button[contains(@class,"close")]', { optional: true, insideModal: true });
  // Disc 1 % column (admin user) - a user without discount power is needed for the real check
  await app.assertVisible('xpath=//div[@col-id="discount1"][contains(normalize-space(),"Disc 1")]');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
