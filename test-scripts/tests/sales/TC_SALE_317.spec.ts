// TC_SALE_317: After party selection the focus should be on select store(if multi-store) else on product
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, app_defect
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-011 (Sale checklist row 11)
//   - Group: Multi store and unit
//   - Needs: any trade
//   - Settings: Multi Store = Yes (as found)
//   - Data: stores Main Store and QA_Store_2 (created for this case, code QAS2)
// Expected:
//   - Multi-store (a store other than Main/Scrap exists): after party selection the cursor waits on the Store field
//   - Single store: the cursor goes to the Product cell
// Known issue: yes
// spec-hash: 9d0779a01490a1da
import { test, expect } from '../../lib/fixtures';

test('After party selection the focus should be on select store(if multi-store) else… → in QA Computer Hardware → Multi-store (a store other than Main/Scrap exists): after party selec…', { tag: ['@TC_SALE_317', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_317', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Computer Hardware', { preconds: ['Multi Store = Yes'] });
  // Precondition: Multi Store = Yes
  await app.ensureSetting('Multi Store = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(3);
  // Multi-store company
  await app.assertSetting('Multi Store = Yes');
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
  // Party picked; let the cursor move
  await app.sleep(3);
  // Store field shown (stores: Main Store, QA_Store_2)
  await app.assertVisible('input[id^="txtStore"]');
  await app.screenshot('TC_SALE_317');
  // Expected: after party selection the cursor waits on Store (a store other than Main/Scrap exists)
  await app.assertVisible('input[id^="txtStore"]:focus');
  await app.cleanup(async () => {
    await app.click('xpath=//*[normalize-space()="Select Item"]/..//button[contains(@class,"close")]', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
