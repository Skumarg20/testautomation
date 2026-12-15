// TC_PUR_033: Return dated before the original bill date
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, boundary, unverified, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase-return-debit-note.md PRD-14 (n/a)
//   - Group: J14a Purchase return (Purchase > Return)
// Expected:
//   - UNVERIFIED. EXISTING PR-005 covers only a date outside the financial year
// Destructive: yes
// spec-hash: 00371acac3c113f5
import { test, expect } from '../../lib/fixtures';

test('Return dated before the original bill date → in QA GST Billing General → pick QA_Supplier → UNVERIFIED. EXISTING PR-005 covers only a date outside the financial…', { tag: ['@TC_PUR_033', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_033', createsData: false });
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
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Bill Details');
  // Close Bill Details to change the date first
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await app.click('input[id^="txtEntryDate"]');
  await app.press('Control+a', { target: 'input[id^="txtEntryDate"]' });
  // Entry date before the bill date
  await app.fill('input[id^="txtEntryDate"]', '01/04/2025');
  await app.press('Enter');
  await app.sleep(2);
  await app.screenshot('TC_PUR_033_msg');
  // Nothing saved
  await app.assertNoText('saved successfully');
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
