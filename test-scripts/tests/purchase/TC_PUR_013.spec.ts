// TC_PUR_013: After Batch
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md PC-039 (Purchase checklist row 39)
//   - Group: Batch and expiry
//   - Needs: chemist account
//   - Data: QA_Supplier must be a registered ledger (GSTIN 09AAACQ1234A1Z2); from an unregistered supplier no input GST is computed
// Expected:
//   - 1) If user press Tab for saving bill Gst summary will display
// spec-hash: edb138b739f075b7
import { test, expect } from '../../lib/fixtures';

test('After Batch → in QA GST Chemist → If user press Tab for saving bill Gst summary will display', { tag: ['@TC_PUR_013', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_013', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Chemist');
  // Shortcut Alt+P: new Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Supplier (registered, GSTIN)
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true, note: 'Pick QA_Supplier (registered, GSTIN)' });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { insideModal: true });
  await app.sleep(2);
  // Supplier invoice no.
  await app.fill('[formcontrolname="entryNo"]', 'QA-T013');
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
  // Batch QAT13
  await app.press('Q', { note: 'Batch QAT13' });
  await app.press('A');
  await app.press('T');
  await app.press('1');
  await app.press('3');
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
  // Qty 2
  await app.press('2');
  await app.press('Enter');
  await app.sleep(1);
  // Free: none
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.press('Control+a');
  // Rate 80
  await app.press('8');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-discount1-0');
  await app.press('Enter');
  // Batch Details window (MRP / sale rate of the new batch)
  await app.waitText('Batch Details', { note: 'Batch Details window (MRP / sale rate of the new batch)' });
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(2);
  // Next line
  await app.assertVisible('#txt-itemLinkID-1');
  // Tab after the batch line, to go on to saving
  await app.press('Tab', { note: 'Tab after the batch line, to go on to saving' });
  await app.sleep(3);
  // Cursor moves to the bill footer
  await app.assertVisible('xpath=//input[starts-with(@id,"txtbillDiscountPercentage")][@id=//*[@id=string(.)]/@id or true()]');
  await app.assertText('Tax Info');
  // CGST 9.60
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(normalize-space(.),"9.60")][1]');
  // SGST 9.60
  await app.assertVisible('xpath=//*[normalize-space()="SGST"]/following::*[contains(normalize-space(.),"9.60")][1]');
  // GST summary: CGST Input / SGST Input lines in Additional Details
  await app.assertText('CGST Input');
  // 160 + 9.60 + 9.60
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"179.20")]');
  await app.screenshot('TC_PUR_013');
  // Esc Close on the unsaved bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.waitText('without saving');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
});
