// TC_CSAL_142: Edit from the list and save shows 'Sale Bill updated successfully'
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, list, edit, passed
// Preconditions:
//   - Manual steps: Sale > Bill -> Edit icon -> qty 5 to 10 -> Save
//   - KB: careportal:309042
//   - Data: makes its own bill (QA_Party_Interstate, QA_Item_GST12 x5 then 10)
// Expected:
//   - Message 'Sale Bill updated successfully'; stock reduces by 5 more; party balance updates
// Destructive: yes
// spec-hash: faa6a8958611bea0
import { test, expect } from '../../lib/fixtures';

test('Edit from the list and save shows \'Sale Bill updated successfully\' → in QA Pharma Distribution → save → Message \'Sale Bill updated successfully\'; stock reduces by 5 more; pa…', { tag: ['@TC_CSAL_142', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_142', verifiedOn: '2026-11-19', createsData: true });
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
  await app.sleep(1.5);
  // Party balance before (Select Party list)
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_Interstate"]]//div[@col-id="0"]', 'bal0', { note: 'Party balance before (Select Party list)' });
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
  // Stock before
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]]//div[@col-id="Opening"]', 'stock0', { note: 'Stock before' });
  // Item row
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Batch window (when shown): QAB1
  await app.press('Enter', { target: 'xpath=//ngb-modal-window//div[@col-id="batchName"][normalize-space()="QAB1"]', optional: true, note: 'Batch window (when shown): QAB1' });
  await app.sleep(1.5);
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  // Quantity 5
  await app.press('5');
  await app.press('Enter');
  await app.sleep(1.5);
  // Rate 100.00
  await app.press('Enter');
  await app.sleep(2);
  // 'Update Change Rate', if shown: Don't Store
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true });
  // Invoice Value 500.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"Invoice Value")]/parent::*[contains(.,"500.00")]');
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
  // Close the next (empty) bill, if one opened
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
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
  // Select our bill
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.bn}"]]//div[@col-id="entryNo"]', { note: 'Select our bill' });
  await app.sleep(1);
  // Our bill, 500.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.bn}"]][contains(.,"500.00")]');
  // Edit icon
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.bn}"]]//div[@col-id="1"]//button[contains(@class,"edit")]');
  await app.sleep(5);
  // Bill opens for modify
  await app.waitText('QA_Item_GST12');
  // Qty cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  await app.sleep(1);
  // Qty 5 -> 10
  await app.fill('#txt-quantity-0', '10', { insideModal: true });
  await app.sleep(0.5);
  await app.assertValue('#txt-quantity-0', '10');
  await app.press('Enter');
  await app.sleep(2);
  // Invoice Value 1,000.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"Invoice Value")]/parent::*[contains(.,"1,000.00")]');
  // Save
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Mode Of Payment: SAVE
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Update message
  await app.waitText('Sale Bill updated successfully');
  await app.screenshot('TC_CSAL_142_msg');
  // Close print window, if shown
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  await app.sleep(4);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave any open form
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New bill, only to look at stock and balance
  await app.press('Alt+N', { note: 'New bill, only to look at stock and balance' });
  await app.waitText('Party Name');
  await app.sleep(4);
  await app.press('Enter');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Party balance up by the final bill amount 1,000.00
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_Interstate"]]//div[@col-id="0"]', '{ctx.bal0+1000}', { note: 'Party balance up by the final bill amount 1,000.00' });
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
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
  // Stock down by 10 in all (5 + 5 more)
  await app.assertValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]]//div[@col-id="Opening"]', '{ctx.stock0-10}', { note: 'Stock down by 10 in all (5 + 5 more)' });
  await app.screenshot('TC_CSAL_142');
  await app.cleanup(async () => {
    // Close the item list
    await app.press('Escape');
    await app.sleep(1);
    // Leave the bill (Esc)
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2.5);
    // Close the party list of the next bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill, if still open
    await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
