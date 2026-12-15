// TC_PUR_011: After Entering batch name
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, trade:chemist, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md PC-015 (Purchase checklist row 15)
//   - Group: Batch and expiry
//   - Needs: chemist account
// Expected:
//   - Focus goes to QTY cell
// Destructive: yes
// spec-hash: 5fa2c16c75627f3b
import { test, expect } from '../../lib/fixtures';

test('After Entering batch name → in QA Chemist → pick QA_Supplier → pick QA_Item_GST12 → Focus goes to QTY cell', { tag: ['@TC_PUR_011', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_011', createsData: false });
  await app.useCompany('QA Chemist');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+P');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Invoice No. QA-011-{now}
  await app.fill('input[id^="txtentryNo"]', 'QA-011-{now}');
  await app.press('Enter');
  await app.sleep(1);
  // past Invoice Date
  await app.press('Enter');
  await app.sleep(1.5);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { optional: true });
  await app.sleep(1);
  await app.press('Space');
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.press('Q');
  await app.press('A');
  await app.press('B');
  await app.press('0');
  await app.press('1');
  await app.press('1');
  // Batch QAB011
  await app.press('Enter', { note: 'Batch QAB011' });
  await app.sleep(1.5);
  // Expiry if shown
  await app.fill('input[id^="txt-expiry"]', '12/28', { optional: true });
  await app.press('Enter', { target: 'input[id^="txt-expiry"]', optional: true });
  await app.sleep(1.5);
  // Cursor in Qty of the same line
  await app.assertVisible('#txt-quantity-0:focus');
  // Batch name stays
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QAB011")]', { note: 'Batch name stays' });
  await app.screenshot('TC_PUR_011');
  await app.cleanup(async () => {
    // Leave the bill unsaved
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
