// TC_ACC_063: Verify purchase return without vendor name
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, negative, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/document-catalogue.md PR-004
//   - Group: purchase / return (7)
//   - Active: yes
// Destructive: yes
// spec-hash: c04fc2e91ee383a5
import { test, expect } from '../../lib/fixtures';

test('Verify purchase return without vendor name → in QA Billing General → save', { tag: ['@TC_ACC_063', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_063', createsData: true });
  await app.useCompany('QA Billing General');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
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
  // Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Close Select Party without a party
  await app.press('Escape', { note: 'Close Select Party without a party' });
  await app.sleep(1.5);
  // Party Name stays empty
  await app.assertValue('[formcontrolname="ledgerName"]', '');
  // Save
  await app.press('F10');
  await app.sleep(1);
  // Save refused
  await app.waitText('Please select minimum one item!');
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Mode Of Payment")]');
  await app.screenshot('TC_ACC_063');
  await app.cleanup(async () => {
    // Esc: close the open form
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close a party list, if open
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the form
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    // Leave the unsaved form: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Alt+H', { optional: true });
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
