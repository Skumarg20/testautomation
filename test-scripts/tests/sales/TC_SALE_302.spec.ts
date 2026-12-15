// TC_SALE_302: Check F8 voucher posting
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-048 (Sale checklist row 48)
//   - Group: Keyboard and navigation
//   - Needs: any trade
//   - Data: makes its own bill (QA_Party_Interstate, QA_Item_GST12 x7 = 700.00)
// Expected:
//   - F8 on a saved bill in the Sale bill list (GST Invoice List) opens the GST Invoice Voucher: Dr party = bill amount, Cr Sales = bill amount
// Destructive: yes
// spec-hash: 67d79a2e35bd3233
import { test, expect } from '../../lib/fixtures';

test('Check F8 voucher posting → in QA Pharma Distribution → save → F8 on a saved bill in the Sale bill list (GST Invoice List) opens the…', { tag: ['@TC_SALE_302', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_302', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Pharma Distribution');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Shortcut: new Sale Bill
  await app.press('Alt+N');
  await app.waitText('Party Name');
  await app.sleep(4);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party QA_Party_Interstate
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Bill number
  await app.readValue('xpath=//input[contains(@formcontrolname,"ntryNo") or contains(@formcontrolname,"billNo")]', 'bn');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type the item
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
  await app.sleep(3);
  // Item row
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Batch window (when shown): QAB1
  await app.press('Enter', { target: 'xpath=//ngb-modal-window//div[@col-id="batchName"][normalize-space()="QAB1"]', optional: true, note: 'Batch window (when shown): QAB1' });
  await app.sleep(1.5);
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  // Quantity 7
  await app.press('7');
  await app.press('Enter');
  await app.sleep(1.5);
  // Free -> Sale Rate
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  // Rate 100.00
  await app.press('Enter');
  await app.sleep(2);
  // 'Update Change Rate' popup, if shown: Don't Store
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true });
  // Invoice Value 700.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"Invoice Value")]/parent::*[contains(.,"700.00")]');
  // Leave the grid cell
  await app.press('Escape');
  await app.sleep(1);
  // Save
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Mode Of Payment: SAVE
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Saved: print window
  await app.waitText('Format');
  // Close print window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(4);
  // Next bill opened: close its party list
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  // Close the next (empty) bill
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { insideModal: true });
  await app.sleep(1.5);
  // Exit without saving, when asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Sale bill list
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  await app.sleep(4);
  // Our bill (today, 700.00) is listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.bn}"]][contains(.,"700.00")]');
  // Select our bill
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.bn}"]]//div[@col-id="entryNo"]', { note: 'Select our bill' });
  await app.sleep(1);
  // F8: voucher posting
  await app.press('F8');
  await app.waitText('GST Invoice Voucher');
  await app.sleep(1.5);
  // Dr QA_Party_Interstate 700.00
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"Dr")][contains(.,"QA_Party_Interstate")][contains(.,"700.00")]');
  // Cr Sales 700.00
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"Cr")][contains(.,"Sales")][contains(.,"700.00")]');
  await app.screenshot('TC_SALE_302');
  await app.cleanup(async () => {
    // Close the voucher
    await app.press('Escape');
    await app.sleep(1.5);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
  });
});
