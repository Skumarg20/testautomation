// TC_PUR_039: Each trade account (chemist, pharma, retail, grocery) can open Purchase > Return
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase-return-debit-note.md PRD-20 (scenarios/auth.md RB-* (roles unknown))
//   - Group: J14a Purchase return (Purchase > Return)
// Expected:
//   - UNVERIFIED. Which accounts expose the screen is not in the KB. The debit-note ticket fields (batch, parameter window) differ by trade. Q7
// Destructive: yes
// spec-hash: 9e55c223620d9236
import { test, expect } from '../../lib/fixtures';

test('Each trade account (chemist, pharma, retail, grocery) can open Purchase > Return → in QA Chemist → in QA Pharma Distribution → UNVERIFIED. Which accounts expose the screen is not in the KB. The de…', { tag: ['@TC_PUR_039', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_039', createsData: false });
  await app.useCompany('QA Chemist');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Return
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]');
  await app.sleep(4);
  // QA Chemist: Purchase Return list opens
  await app.assertText('Return');
  // Create/F2
  await app.press('F2');
  await app.sleep(4);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Entry tab 'Purchase Return Debit Note'
  await app.assertText('Purchase Return');
  await app.screenshot('TC_PUR_039_1');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1.5);
    await app.closeForm({ optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  await app.useCompany('QA Pharma Distribution');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Return
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]');
  await app.sleep(4);
  // QA Pharma Distribution: Purchase Return list opens
  await app.assertText('Return');
  // Create/F2
  await app.press('F2');
  await app.sleep(4);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Entry tab 'Purchase Return Debit Note'
  await app.assertText('Purchase Return');
  await app.screenshot('TC_PUR_039_2');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1.5);
    await app.closeForm({ optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Return
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]');
  await app.sleep(4);
  // QA Billing General: Purchase Return list opens
  await app.assertText('Return');
  // Create/F2
  await app.press('F2');
  await app.sleep(4);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Entry tab 'Purchase Return Debit Note'
  await app.assertText('Purchase Return');
  await app.screenshot('TC_PUR_039_3');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1.5);
    await app.closeForm({ optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  await app.useCompany('QA Grocery');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Return
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]');
  await app.sleep(4);
  // QA Grocery: Purchase Return list opens
  await app.assertText('Return');
  // Create/F2
  await app.press('F2');
  await app.sleep(4);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Entry tab 'Purchase Return Debit Note'
  await app.assertText('Purchase Return');
  await app.screenshot('TC_PUR_039_4');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1.5);
    await app.closeForm({ optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
