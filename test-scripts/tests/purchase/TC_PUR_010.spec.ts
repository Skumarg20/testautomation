// TC_PUR_010: After selecting Item
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, trade:chemist, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md PC-014 (Purchase checklist row 14)
//   - Group: Batch and expiry
//   - Needs: chemist account
// Expected:
//   - Focus goes to batch cell user can enter batch name
// Destructive: yes
// spec-hash: 5623a2aca5eff9ab
import { test, expect } from '../../lib/fixtures';

test('After selecting Item → in QA Chemist → pick QA_Supplier → pick QA_Item_GST12 → Focus goes to batch cell user can enter batch name', { tag: ['@TC_PUR_010', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_010', createsData: false });
  await app.useCompany('QA Chemist');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.press('Alt+p');
  await app.sleep(2);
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
  // Enter manually (when asked)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.fill('xpath=//input[starts-with(@id,"txtentryNo")]', 'QA-PUR-010-{now}');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1.5);
  // Close a pending window if any
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Item list
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  await app.sleep(3);
  // Cursor on Batch of the same line
  await app.assertVisible('#txt-batchLinkID-0', { note: 'Cursor on Batch of the same line' });
  await app.press('Q', { target: '#txt-batchLinkID-0' });
  await app.press('A');
  await app.press('B');
  await app.press('0');
  await app.press('1');
  await app.press('0');
  await app.sleep(1);
  await app.screenshot('TC_PUR_010');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
