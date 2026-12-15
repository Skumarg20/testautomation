// TC_PUR_077: Save with no supplier / no item / no Invoice No.
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, negative, unverified, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase.md PU-13 (question)
//   - Data: QA_Supplier; the bill is never saved
// Expected:
//   - Validation text UNVERIFIED
// spec-hash: a28df400159cbd09
import { test, expect } from '../../lib/fixtures';

test('Save with no supplier / no item / no Invoice No. → in QA Automobile → save → pick QA_Supplier → Validation text UNVERIFIED', { tag: ['@TC_PUR_077', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_077', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Automobile');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Close the supplier list without choosing
  await app.press('Escape');
  await app.sleep(1.5);
  // Save with no supplier
  await app.press('F10');
  // Not saved: the supplier list opens again (supplier is required)
  await app.waitText('Select Party');
  await app.assertVisible('xpath=//ngb-modal-window//input[@id="SearchBox"]');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Save with no Invoice No. and no item
  await app.press('F10');
  await app.sleep(1.5);
  // Error mark on Invoice No.
  await app.assertVisible('xpath=//a[@id="ErrorRef-Invoice_No."]');
  // Open the error text
  await app.click('xpath=//a[@id="ErrorRef-Invoice_No."]');
  // Validation text
  await app.waitText('Invoice No. required !');
  await app.screenshot('TC_PUR_077_invno');
  // Give an Invoice No.
  await app.fill('input[id^="txtentryNo"]', 'QA-V77');
  // Save with no item
  await app.press('F10');
  // Validation text for no item
  await app.waitText('Please Select Minimum One Item!');
  await app.screenshot('TC_PUR_077_noitem');
  await app.sleep(2);
  await app.cleanup(async () => {
    // Leave without saving
    await app.press('Escape');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.click('role=button:Close', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // A new purchase bill opens with the supplier list
    await app.press('Escape');
    await app.sleep(2);
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
