// TC_CHEM_141: Save a salt with the name empty is refused
// Source: test-cases/trades/trade_chemist_pharma.yaml (manual case); written as a Playwright script on 11-Dec-2026.
// Reviewer remark (TestCase_withRemark.xlsx): "Software does not allow to fill any value without filling the Salt name"
//   -> the old step "tick More Info and type Indication = Test" is removed. With the name empty the cursor cannot
//   leave Salt Name (Tab / Enter keep it there and 'Salt name required !' shows), and F10 does not save.
// Module: masters   Priority: p2
// Tags: trade:chemist, trade:pharma, salt, masters, negative
// Preconditions:
//   - Company QA Chemist (business type 5); Control Room 'Salt Master' = Yes; admin user
// Expected:
//   - Tab / Enter with an empty name: the cursor stays on Salt Name and 'Salt name required !' is shown
//   - F10: the salt is not saved, Create Salt stays open with Salt Name marked as required
//   - After closing: no blank row in the Salt List
// Destructive: no
import { test, expect } from '../../lib/fixtures';

test('Save Salt Without Name Is Refused → Open Salt List In QA Chemist → Create/F2 → Leave Salt Name Empty → Press Tab → Cursor Stays On Salt Name With Salt name required ! → Press F10 → Create Salt Stays Open, Name Marked Required → Close → No Blank Row In Salt List', { tag: ['@TC_CHEM_141', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_141', createsData: false });
  await app.useCompany('QA Chemist', { preconds: ['Salt Master = Yes'] });
  await app.ensureSetting('Salt Master = Yes', { optionalEnv: true });
  await app.openScreen('salt');
  await app.waitText('Salt List');
  await app.sleep(2);
  // Create/F2: the cursor is on Salt Name
  await app.press('F2');
  await app.waitText('Create Salt');
  await app.sleep(2);
  await app.assertVisible('#txtSaltName:focus');
  await app.assertValue('#txtSaltName', '');
  // Tab with the name empty: the cursor cannot leave Salt Name
  await app.press('Tab');
  await app.sleep(1);
  await app.assertVisible('#txtSaltName:focus');
  await app.assertText('Salt name required !');
  // Enter: same
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txtSaltName:focus');
  // F10 Save: refused
  await app.press('F10');
  await app.sleep(2);
  await app.assertText('Create Salt');
  await app.assertVisible('#txtSaltName.ctrlInvalid');
  await app.assertVisible('#txtSaltName:focus');
  await app.assertValue('#txtSaltName', '');
  await app.screenshot('TC_CHEM_141_refused');
  // Esc closes the window (answer Yes to 'Are you sure you want to close?')
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.assertNotVisible('#txtSaltName');
  // No blank row in the Salt List
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-center-cols-container")]//div[@role="row"][.//div[@col-id="name"][normalize-space()=""]]');
  await app.screenshot('TC_CHEM_141');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
