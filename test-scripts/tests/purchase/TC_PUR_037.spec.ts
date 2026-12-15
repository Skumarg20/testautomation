// TC_PUR_037: Special characters, unicode and over-long text in party search, remarks, batch
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, negative, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase-return-debit-note.md PRD-18 (edge-case checklist)
//   - Group: J14a Purchase return (Purchase > Return)
// Expected:
//   - No crash; value stored or rejected with a message. Limits UNVERIFIED
// Destructive: yes
// spec-hash: 5b9686670c4952ac
import { test, expect } from '../../lib/fixtures';

test('Special characters, unicode and over-long text in party search, remarks, batch → in QA GST Billing General → pick QA_Supplier → No crash; value stored or rejected with a message. Limits UNVERIFIED', { tag: ['@TC_PUR_037', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_037', createsData: false });
  await app.useCompany('QA GST Billing General');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Return (+): new Purchase Return Debit Note
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]/following-sibling::a[contains(@class,"addLInks")]');
  await app.sleep(4);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Special and Hindi chars
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', '\' % _ <script> & कख', { insideModal: true });
  await app.sleep(2.5);
  // No match, no error
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]');
  // 300 characters
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX', { insideModal: true });
  await app.sleep(2.5);
  // Party window still works
  await app.assertVisible('xpath=//ngb-modal-window//input[@id="SearchBox"]');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Bill Details');
  await app.select('#returnOfBill', 'Manual');
  await app.sleep(1);
  await app.click('role=button:Ok', { insideModal: true });
  await app.sleep(2);
  // Normal pick works after the bad input
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier', { note: 'Normal pick works after the bad input' });
  await app.screenshot('TC_PUR_037');
  await app.cleanup(async () => {
    // Esc: close the open form/popup
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Esc: close the open form/popup
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
