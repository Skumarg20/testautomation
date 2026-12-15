// TC_CHEM_148: Purchase without expiry on a batch item is refused when Expiry Date Required = Yes
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:chemist, trade:pharma, purchase, expiry, validation, negative, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Expiry Date Required (CR 116) = Yes
//   - Manual steps: Purchase > Bill -> batch window -> leave Expiry empty -> Enter
//   - Open question: expiry is shown when Yes, but is it mandatory? exact message. Re-check 2026-11-17: careportal:296926 only explains enabling/disabling the Expiry date column in the purchase bill; no mandatory rule or message found
// Expected:
//   - Batch row not accepted without an expiry date
// Destructive: yes
// spec-hash: 33d9bbe96d3753c8
import { test, expect } from '../../lib/fixtures';

test('Purchase without expiry on a batch item is refused when Expiry Date Required =… → in QA GST Chemist → set Expiry Date Required = Yes → save → Batch row not accepted without an expiry date', { tag: ['@TC_CHEM_148', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_148', createsData: true });
  await app.useCompany('QA GST Chemist', { preconds: ['Expiry Date Required = Yes'] });
  // Precondition: Expiry Date Required = Yes
  await app.ensureSetting('Expiry Date Required = Yes', { optionalEnv: true });
  // CR 116; runner restores
  await app.setSetting('Expiry Date Required = Yes');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Party QA_Supplier selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Invoice No.
  await app.fill('input[id^="txtentryNo"]', 'QA-C148-{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  // Enter on Invoice Date (today)
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('#txt-itemLinkID-0');
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('#txt-batchLinkID-0');
  await app.press('Q');
  await app.press('B');
  await app.press('1');
  await app.press('4');
  await app.press('8');
  await app.press('N');
  await app.press('Enter');
  await app.sleep(1);
  // Leave Expiry empty
  await app.press('Enter');
  await app.sleep(1.5);
  // Not accepted: cursor does not move on to Qty
  await app.assertNotVisible('#txt-quantity-0:focus');
  await app.screenshot('TC_CHEM_148');
  // Try to save
  await app.press('F10');
  await app.sleep(2.5);
  // Not saved
  await app.assertNoText('Purchase Bill saved successfully');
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
