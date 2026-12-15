// TC_CSAL_154: E-way bill alert for bill amount above Rs 50,000 - answering No keeps the bill
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, eway, app_defect
// Preconditions:
//   - Settings: Control Room > E-way Bill > Configure > If bill amount > Rs 50,000 = Alert
//   - Manual steps: bill of 50,001 -> Save -> decline e-way generation; repeat with 50,000
//   - KB: careportal:308534
// Expected:
//   - 50,001: alert shown; 50,000: no alert
// Known issue: yes
// Destructive: yes
// spec-hash: c037f954438feb1c
import { test, expect } from '../../lib/fixtures';

test('E-way bill alert for bill amount above Rs 50,000 - answering No keeps the bill → in QA GST Billing General → save → 50,001: alert shown; 50,000: no alert', { tag: ['@TC_CSAL_154', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_154', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA GST Billing General', { preconds: ['000 = Alert', 'Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: 000 = Alert
  await app.ensureSetting('000 = Alert', { optionalEnv: true });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // Party list (Ask Party in Retail Billing = Ask)
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Cursor on the first Product cell
  await app.sleep(3);
  // Type QA_Item_Exempt (the item list opens and filters)
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('E');
  await app.press('x');
  await app.press('e');
  await app.press('m');
  await app.press('p');
  await app.press('t');
  await app.sleep(2);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_Exempt"]');
  // Take QA_Item_Exempt
  await app.press('Enter');
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 1001
  await app.press('1');
  await app.press('0');
  await app.press('0');
  await app.press('1');
  await app.press('Enter');
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Enter');
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(1);
  // Exempt item at 50, no GST: 1001 x 50 = 50,050.00 (just above 50,000)
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"50,050.00")]');
  // Save
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  // 50,050: 'Bill amount is more than 50000 Want to generate E-way Bill ?'
  await app.waitText('Want to generate E-way Bill');
  await app.screenshot('TC_CSAL_154_alert');
  // Decline (Later)
  await app.click('#btnLater', { insideModal: true });
  // The bill is still saved: print window
  await app.waitText('Select Format');
  // Close the print window
  await app.press('Escape');
  await app.sleep(4);
  // Close the party list of the next new bill
  await app.press('Escape');
  await app.sleep(1);
  // Esc Close the empty bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(2);
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // Party list (Ask Party in Retail Billing = Ask)
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Cursor on the first Product cell
  await app.sleep(3);
  // Type QA_Item_Exempt (the item list opens and filters)
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('E');
  await app.press('x');
  await app.press('e');
  await app.press('m');
  await app.press('p');
  await app.press('t');
  await app.sleep(2);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_Exempt"]');
  // Take QA_Item_Exempt
  await app.press('Enter');
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 1000
  await app.press('1');
  await app.press('0');
  await app.press('0');
  await app.press('0');
  await app.press('Enter');
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Enter');
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(1);
  // 1000 x 50 = 50,000.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"50,000.00")]');
  // Save
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  // 50,000: saved straight to the print window
  await app.waitText('Select Format');
  // No e-way bill alert at exactly 50,000
  await app.assertNotVisible('#btnLater');
  await app.screenshot('TC_CSAL_154_50000');
  // Close the print window
  await app.press('Escape');
  await app.sleep(4);
  // Close the party list of the next new bill
  await app.press('Escape');
  await app.sleep(1);
  // Esc Close the empty bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(2);
});
