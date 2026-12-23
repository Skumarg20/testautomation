// TC_CSAL_036: Indicate when sale rate is below purchase rate or above MRP
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, passed
// Preconditions:
//   - Settings: Control Room setting 163 'Indicate if (Sales Rates < Purchase Rates) or (Sales Rate > MRP) -Sale' = Yes
//   - Data: item purchase rate 80, MRP 120
//   - Manual steps: Sale > Bill -> item -> rate 70, then rate 130
//   - KB: registry setting 163 (default F); registry 4124 'Billing rate greater then M.R.P on sale' (re-checked)
//   - Open question: re-checked KB - only registry 163 and a separate setting 4124 'Billing rate greater then M.R.P on sale' exist; no indication text or design doc found.
//   - Data: QA_Item_GST18 batch QAB18 (cost 150.00, MRP 236.00, sale rate 200.00); party QA_Party_Interstate
//   - Settings: setting 163 is not shown in the Control Room of QA Pharma Distribution; the indication works as the company stands
// Expected:
//   - An indication is shown for rate 70 and for rate 130; rate 100 gives no indication
// spec-hash: 0839298ca5bb09b2
import { test, expect } from '../../lib/fixtures';

test('Indicate when sale rate is below purchase rate or above MRP → in QA Pharma Distribution → An indication is shown for rate 70 and for rate 130; rate 100 gives n…', { tag: ['@TC_CSAL_036', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_036', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['MRP) -Sale = Yes'] });
  // Precondition: MRP) -Sale = Yes
  await app.ensureSetting('MRP) -Sale = Yes', { optionalEnv: true });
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
  await app.press('8');
  await app.sleep(3);
  // Item row
  await app.click('xpath=//ngb-modal-window//div[@col-id="Product"][normalize-space()="QA_Item_GST18"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Batch window (when shown): QAB18
  await app.press('Enter', { target: 'xpath=//ngb-modal-window//div[@col-id="batchName"][normalize-space()="QAB18"]', optional: true, note: 'Batch window (when shown): QAB18' });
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
  await app.press('Control+A');
  // Rate 140: below the cost 150.00
  await app.press('1');
  await app.sleep(0.3);
  await app.press('4');
  await app.sleep(0.3);
  await app.press('0');
  await app.sleep(0.3);
  await app.assertValue('#txt-salePurchaseRate-0', '140');
  await app.press('Enter');
  // Loss indication popup
  await app.waitText('Net Loss');
  await app.assertText('Loss Amt.');
  await app.screenshot('TC_CSAL_036_below_cost');
  // Yes: keep the rate
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(1.5);
  // Back to Sale Rate
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate"]');
  await app.sleep(1);
  // Rate 250: above the MRP 236.00
  await app.fill('#txt-salePurchaseRate-0', '250', { insideModal: true });
  await app.sleep(0.5);
  await app.assertValue('#txt-salePurchaseRate-0', '250');
  await app.press('Enter');
  // MRP indication message
  await app.waitText('All Sale Rates Should Not Be More Than From M.R.P.');
  await app.screenshot('TC_CSAL_036_above_mrp');
  // Rate is refused: the cursor stays on Sale Rate
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  // Let the message close
  await app.sleep(6);
  // Rate 200: between cost and MRP
  await app.fill('#txt-salePurchaseRate-0', '200', { insideModal: true });
  await app.sleep(0.5);
  await app.assertValue('#txt-salePurchaseRate-0', '200');
  await app.press('Enter');
  await app.sleep(2);
  // 'Update Change Rate' popup (shown when the rate differs from the master): Don't Store
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Rate accepted: cursor moves on to Disc 1
  await app.assertVisible('#txt-discount1-0:focus');
  // No loss popup
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Net Loss")]');
  // Amount 200.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"200.00")]');
  await app.screenshot('TC_CSAL_036_ok');
  await app.sleep(1);
  // End the grid cell edit
  await app.press('Escape');
  await app.sleep(1.5);
  await app.sleep(1);
  // Close button of the bill
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { insideModal: true });
  await app.sleep(1.5);
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
});
