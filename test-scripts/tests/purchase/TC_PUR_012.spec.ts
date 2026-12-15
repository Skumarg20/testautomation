// TC_PUR_012: After Discount
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, trade:chemist, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md PC-033 (Purchase checklist row 33)
//   - Group: Batch and expiry
//   - Needs: chemist account
// Expected:
//   - Batch Window will open
// Destructive: yes
// spec-hash: 507ad3eb8edcde4a
import { test, expect } from '../../lib/fixtures';

test('After Discount → in QA GST Chemist → Batch Window will open', { tag: ['@TC_PUR_012', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_012', createsData: false });
  await app.useCompany('QA GST Chemist');
  // Shortcut Alt+P: new Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true, note: 'Pick QA_Supplier_Reg' });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { insideModal: true });
  await app.sleep(2);
  // Supplier invoice no.
  await app.fill('[formcontrolname="entryNo"]', 'QA-P012');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('#txt-itemLinkID-0');
  // Type QA_Item_GST12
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
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('#txt-batchLinkID-0');
  // Batch QAB012
  await app.press('Q', { note: 'Batch QAB012' });
  await app.press('A');
  await app.press('B');
  await app.press('0');
  await app.press('1');
  await app.press('2');
  await app.press('Enter');
  await app.sleep(1);
  // Expiry 12/28
  await app.press('1');
  await app.press('2');
  await app.press('2');
  await app.press('8');
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-quantity-0');
  // Qty 10
  await app.press('1');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Free: none
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.press('Control+a');
  // Rate 100
  await app.press('1');
  await app.press('0');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-discount1-0');
  await app.press('Control+a');
  await app.press('Enter');
  // Batch Details window
  await app.waitText('Batch Details', { note: 'Batch Details window' });
  await app.sleep(1);
  // M.R.P. field
  await app.assertVisible('#txtmrp');
  await app.assertText('Rate A');
  await app.assertText('Rate H');
  // Margin table last row 'New'
  await app.assertText('New');
  await app.screenshot('TC_PUR_012');
  // Close Batch Details
  await app.press('Escape', { note: 'Close Batch Details' });
  await app.sleep(1.5);
  // Esc Close on the unsaved bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.waitText('without saving');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  await app.cleanup(async () => {
    // Leave any unsaved bill
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
