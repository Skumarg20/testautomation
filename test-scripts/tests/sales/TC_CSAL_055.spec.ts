// TC_CSAL_055: Show Bill wise Margin in Percentage / Amount / Both / No
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, settings, profit, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Sale Bill > Settings > Show Bill wise Margin in = each value in turn
//   - Data: item cost 80, rate 100
//   - KB: registry 227 (0 percentage, 1 Amount, 2 Both, 3 No; applies to sale bill and sale challan)
// Expected:
//   - Percentage: margin shown as %; Amount: as rupees (20.00); Both: both; No: margin not shown
// Destructive: yes
// spec-hash: 0cec0b7d39e49117
import { test, expect } from '../../lib/fixtures';

test('Show Bill wise Margin in Percentage / Amount / Both / No → in QA Billing General → set Show Bill wise Margin in = Percentage → Percentage: margin shown as %; Amount: as rupees (20.00); Both: both…', { tag: ['@TC_CSAL_055', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_055', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Show Bill wise Margin in = each value in turn'] });
  // Precondition: Show Bill wise Margin in = each value in turn
  await app.ensureSetting('Show Bill wise Margin in = each value in turn', { optionalEnv: true });
  await app.setSetting('Show Bill wise Margin in = Percentage');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST12');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('1', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Rate 100 (cost 80)
  await app.assertValue('#txt-salePurchaseRate-0', '100');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(2);
  // Margin shown as %
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Margin")][contains(.,"%")]');
  // no amount
  await app.assertNotVisible('xpath=//*[contains(normalize-space(.),"Margin")][contains(normalize-space(.),"20.00")]');
  await app.screenshot('TC_CSAL_055_Percentage');
  // Close any open list
  await app.press('Escape');
  await app.sleep(1);
  // Esc Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  // Exit without saving: Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.setSetting('Show Bill wise Margin in = Amount');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST12');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('1', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Rate 100 (cost 80)
  await app.assertValue('#txt-salePurchaseRate-0', '100');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(2);
  // Margin 20.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Margin")][contains(normalize-space(.),"20.00")]');
  await app.screenshot('TC_CSAL_055_Amount');
  // Close any open list
  await app.press('Escape');
  await app.sleep(1);
  // Esc Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  // Exit without saving: Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.setSetting('Show Bill wise Margin in = Both(% and amount)');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST12');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('1', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Rate 100 (cost 80)
  await app.assertValue('#txt-salePurchaseRate-0', '100');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(2);
  // amount
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Margin")][contains(normalize-space(.),"20.00")]');
  // and %
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Margin")][contains(.,"%")]');
  await app.screenshot('TC_CSAL_055_Both');
  // Close any open list
  await app.press('Escape');
  await app.sleep(1);
  // Esc Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  // Exit without saving: Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
});
