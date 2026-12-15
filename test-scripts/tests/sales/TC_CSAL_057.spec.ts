// TC_CSAL_057: Round off Upper always rounds up and Lower always rounds down
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, calculation, roundoff, unverified, passed
// Preconditions:
//   - Settings: Round off mode Upper (2) then Lower (3)
//   - Data: bill total 100.10
//   - KB: sales-purchase/08 D1-D2 (Math.ceil / Math.floor; lookup 1215); onedrive MBRound_off.xlsx#1, careportal:306258#0 (re-checked)
//   - Open question: re-checked KB - careportal:306258 only has 'Round Off Required in Sale?' Yes/No; MBRound_off.xlsx compares old and new Round Off behaviour but the retrieved text does not name Upper/Lower. Are they selectable in the UI?
//   - Setting: Round off Required in Sale? (Control Room; Auto/Upper/Lower/None) = Upper, then Lower, put back to Auto at the end
//   - Data: the steps save two Cash Account bills of QA_Item_GST12 1 x 100.10 (rate edited below MRP 120)
// Expected:
//   - Upper: 101.00 (+0.90); Lower: 100.00 (-0.10)
// Destructive: yes
// spec-hash: e45a6fb499f71e92
import { test, expect } from '../../lib/fixtures';

test('Round off Upper always rounds up and Lower always rounds down → in QA Billing General → set Round off Required in Sale? = Upper → save → Upper: 101.00 (+0.90); Lower: 100.00 (-0.10)', { tag: ['@TC_CSAL_057', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_057', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['Auto/Upper/Lower/None) = Upper'] });
  // Precondition: Auto/Upper/Lower/None) = Upper
  await app.ensureSetting('Auto/Upper/Lower/None) = Upper', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Round off = Upper
  await app.setSetting('Round off Required in Sale? = Upper');
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.clickText('QA_Item_GST12', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('1', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('.', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  // Rate 100.10 (bill total 100.10)
  await app.assertValue('#txt-salePurchaseRate-0', '100.10');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(2);
  // Leave the grid
  await app.clickText('Bill No.');
  // Save (round-off is applied on save)
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  await app.waitText('Sale Bill Saved Successfully');
  await app.sleep(1);
  // Round Off row 0.90
  await app.assertVisible('xpath=//*[normalize-space()="Round Off"]/following::*[contains(normalize-space(),"0.90")][1]');
  // Upper: Invoice Value 101.00
  await app.assertVisible('xpath=//*[contains(normalize-space(),"Invoice Value")][contains(normalize-space(),"101.00")]');
  await app.screenshot('TC_CSAL_057_Upper');
  // Close the Print window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  // Close the next blank bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Round off = Lower
  await app.setSetting('Round off Required in Sale? = Lower');
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.clickText('QA_Item_GST12', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('1', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('.', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  // Rate 100.10 (bill total 100.10)
  await app.assertValue('#txt-salePurchaseRate-0', '100.10');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(2);
  // Leave the grid
  await app.clickText('Bill No.');
  // Save (round-off is applied on save)
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  await app.waitText('Sale Bill Saved Successfully');
  await app.sleep(1);
  // Round Off row - 0.10
  await app.assertVisible('xpath=//*[normalize-space()="Round Off"]/following::*[contains(normalize-space(),"0.10")][1]');
  // Lower: Invoice Value 100.00
  await app.assertVisible('xpath=//*[contains(normalize-space(),"Invoice Value")][contains(normalize-space(),"100.00")]');
  await app.screenshot('TC_CSAL_057_Lower');
  // Close the Print window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  // Close the next blank bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.cleanup(async () => {
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    // Put the setting back
    await app.setSetting('Round off Required in Sale? = Auto');
  });
});
