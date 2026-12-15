// TC_CSAL_056: Round off Auto/Normal rounds 0.50 up and 0.49 down to whole rupees
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, calculation, roundoff, boundary, passed
// Preconditions:
//   - Settings: Control Room > Round off Required in Sale? = Yes/Auto (CR 4029, mode 1 Normal)
//   - Data: bills whose total before round-off is 100.50 and 100.49
//   - KB: sales-purchase/08 D1, D2 (Math.round to whole units, applied at save); careportal:306258
//   - Data: QA_Item_GST12 batch QAB1; party QA_Party_Interstate; totals made by editing the rate (100.50 / 100.49)
// Expected:
//   - 100.50 -> invoice 101.00 with Round Off +0.50; 100.49 -> 100.00 with Round Off -0.49
// spec-hash: ed5ef0937b2879a6
import { test, expect } from '../../lib/fixtures';

test('Round off Auto/Normal rounds 0.50 up and 0.49 down to whole rupees → in QA Pharma Distribution → 50 -> invoice 101.00 with Round Off +0.50; 100.49 -> 100.00 with Roun…', { tag: ['@TC_CSAL_056', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_056', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Round off Required in Sale? = Yes/Auto'] });
  // Precondition: Round off Required in Sale? = Yes/Auto
  await app.ensureSetting('Round off Required in Sale? = Yes/Auto', { optionalEnv: true });
  await app.ensureSetting('Round off Required in Sale? = Auto');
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
  // Quantity 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1.5);
  // Free -> Sale Rate
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  // Rate 100.50: total before round off 100.50
  await app.fill('#txt-salePurchaseRate-0', '100.50', { insideModal: true });
  await app.sleep(0.5);
  await app.assertValue('#txt-salePurchaseRate-0', '100.50');
  await app.press('Enter');
  await app.sleep(2);
  // 'Update Change Rate': Don't Store
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Leave the grid cell
  await app.press('Escape');
  await app.sleep(1);
  // Save: round off is applied
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  await app.sleep(3);
  // Bill Amount 101.00
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Bill Amount")][contains(.,"101.00")]');
  await app.screenshot('TC_CSAL_056_a_mop');
  // Close Mode Of Payment without saving
  await app.press('Escape');
  await app.sleep(1.5);
  // Additional Details: Round Off 0.50
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="Round Off"]][contains(.,"0.50")][not(contains(.,"-"))]');
  // Invoice Value 101.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"Invoice Value")]/parent::*[contains(.,"101.00")]');
  await app.screenshot('TC_CSAL_056_a');
  // Back to Sale Rate
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate"]');
  await app.sleep(1);
  // Rate 100.49: total before round off 100.49
  await app.fill('#txt-salePurchaseRate-0', '100.49', { insideModal: true });
  await app.sleep(0.5);
  await app.assertValue('#txt-salePurchaseRate-0', '100.49');
  await app.press('Enter');
  await app.sleep(2);
  // 'Update Change Rate': Don't Store
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Leave the grid cell
  await app.press('Escape');
  await app.sleep(1);
  // Save: round off is applied
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  await app.sleep(3);
  // Bill Amount 100.00
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Bill Amount")][contains(.,"100.00")]');
  await app.screenshot('TC_CSAL_056_b_mop');
  // Close Mode Of Payment without saving
  await app.press('Escape');
  await app.sleep(1.5);
  // Additional Details: Round Off -0.49
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="Round Off"]][contains(.,"0.49")][contains(.,"-")]');
  // Invoice Value 100.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"Invoice Value")]/parent::*[contains(.,"100.00")]');
  await app.screenshot('TC_CSAL_056_b');
  await app.cleanup(async () => {
    // Leave the bill (Esc)
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2.5);
    // Close button of the bill, if still open
    await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
