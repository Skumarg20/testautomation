// TC_GRBI_060: CR 163 = Yes indicates a row whose sale rate is below purchase rate or above M.R.P
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:grocery, trade:billing, mrp, settings, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Indicate if (Sales Rates < Purchase Rates) or (Sales Rate > MRP) (CR 163) = Yes; CR 4124 = 3
//   - Data: item P.Rate 40, M.R.P 50
//   - Manual steps: Sale > Bill -> row 1 Rate 35; row 2 Rate 55
//   - KB: registry setting 163 (indicateSaleRateMrp, default F)
//   - Open question: what is the indication (row colour, popup)? Re-check 2026-11-17: no KB source describes the CR 163 indication.
// Expected:
//   - Both rows are flagged; with CR 163 = No they are not
// Destructive: yes
// spec-hash: 415d12e74f5ff556
import { test, expect } from '../../lib/fixtures';

test('CR 163 = Yes indicates a row whose sale rate is below purchase rate or above M… → in QA GST Grocery → Both rows are flagged; with CR 163 = No they are not', { tag: ['@TC_GRBI_060', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_060', createsData: false });
  await app.useCompany('QA GST Grocery', { preconds: ['MRP) = Yes', 'CR 4124 = 3'] });
  // Precondition: MRP) = Yes
  await app.ensureSetting('MRP) = Yes', { optionalEnv: true });
  // Precondition: CR 4124 = 3
  await app.ensureSetting('CR 4124 = 3', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(3);
  // CR 163 on
  await app.setSetting('Indicate if (Sales Rates < Purchase Rates) or (Sales Rate > MRP) = Yes');
  await app.press('Alt+H');
  await app.sleep(3);
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Party list opens
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Wait for the cursor to reach the first product cell
  await app.sleep(4);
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
  await app.sleep(1.5);
  // Take the item
  await app.press('Enter');
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  // M.R.P lot
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0', optional: true });
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  // Rate 70: below P.Rate 80
  await app.press('7', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.assertValue('#txt-salePurchaseRate-0', '70');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(2);
  // Loss indication popup
  await app.waitText('Net Loss');
  await app.assertText('Loss Amt.');
  await app.screenshot('TC_GRBI_060_below');
  // Yes: keep the rate
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(1.5);
  // Back to Sale Rate
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate"]');
  await app.sleep(1);
  // Rate 130: above M.R.P 120
  await app.fill('#txt-salePurchaseRate-0', '130', { insideModal: true });
  await app.sleep(0.5);
  await app.press('Enter');
  await app.sleep(2);
  // MRP indication
  await app.waitText('All Sale Rates Should Not Be More Than From M.R.P.');
  await app.screenshot('TC_GRBI_060_above');
  // Let the message close
  await app.sleep(5);
  // Rate 100: between P.Rate and M.R.P
  await app.fill('#txt-salePurchaseRate-0', '100', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Rate inside the band: not flagged
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Net Loss")]');
  // End the cell edit
  await app.press('Escape');
  await app.sleep(1.5);
  // Close the bill
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { insideModal: true });
  await app.sleep(1.5);
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
  await app.press('Alt+H');
  await app.sleep(3);
  // CR 163 off
  await app.setSetting('Indicate if (Sales Rates < Purchase Rates) or (Sales Rate > MRP) = No');
  await app.press('Alt+H');
  await app.sleep(3);
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Party list opens
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Wait for the cursor to reach the first product cell
  await app.sleep(4);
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
  await app.sleep(1.5);
  // Take the item
  await app.press('Enter');
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  // M.R.P lot
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0', optional: true });
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  // Rate 70: below P.Rate 80
  await app.press('7', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.assertValue('#txt-salePurchaseRate-0', '70');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true });
  await app.sleep(1);
  // CR 163 = No: no loss indication
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Net Loss")]');
  await app.screenshot('TC_GRBI_060_off_below');
  // Back to Sale Rate
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate"]');
  await app.sleep(1);
  // Rate 130: above M.R.P 120
  await app.fill('#txt-salePurchaseRate-0', '130', { insideModal: true });
  await app.sleep(0.5);
  await app.press('Enter');
  await app.sleep(2);
  // CR 163 = No: no MRP indication
  await app.assertNoText('All Sale Rates Should Not Be More Than From M.R.P.');
  await app.screenshot('TC_GRBI_060_off_above');
  // End the cell edit
  await app.press('Escape');
  await app.sleep(1.5);
  // Close the bill
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { insideModal: true });
  await app.sleep(1.5);
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
  await app.cleanup(async () => {
    // Leave the unsaved bill
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
