// TC_CPUR_027: Ctrl+R switches the calculation type (inclusive / exclusive) during purchase billing
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, keyboard, calculation, app_defect
// Preconditions:
//   - Settings: Calculation Type in Purchase = Exclusive
//   - Manual steps: Create purchase bill -> item 12% qty 1 rate 100 -> press Ctrl+R
//   - KB: careportal:296572#0 (users can change calculation type during billing by pressing Ctrl+R)
// Expected:
//   - Bill switches to inclusive: total changes from 112.00 to 100.00 (taxable 89.29, tax 10.71); Ctrl+R again restores 112.00
// Known issue: yes
// spec-hash: 261fa06a18c2b865
import { test, expect } from '../../lib/fixtures';

test('Ctrl+R switches the calculation type (inclusive / exclusive) during purchase bi… → in QA GST Computer Hardware → Bill switches to inclusive: total changes from 112.00 to 100.00 (taxa…', { tag: ['@TC_CPUR_027', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_027', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Computer Hardware', { preconds: ['Calculation Type in Purchase = Exclusive'] });
  // Precondition: Calculation Type in Purchase = Exclusive
  await app.ensureSetting('Calculation Type in Purchase = Exclusive', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(3);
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
  await app.fill('[formcontrolname="entryNo"]', 'QA-27-{now}');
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
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Free: none
  await app.press('Enter');
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Purchase rate 100
  await app.press('1');
  await app.press('0');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Disc: none
  await app.press('Enter');
  await app.sleep(2);
  // Exclusive (purchase default): 100 + 12% = 112.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(normalize-space(.),"112.00")]');
  // Tax Info CGST 6.000
  await app.assertVisible('xpath=//div[normalize-space(text())="CGST"]/following-sibling::div[1][contains(normalize-space(.),"6.000")]');
  // Ctrl+R: switch the calculation type
  await app.press('Control+r');
  await app.sleep(3);
  await app.screenshot('TC_CPUR_027_first_ctrl_r');
  // First Ctrl+R: inclusive, invoice 100.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(normalize-space(.),"100.00")]');
  // Taxable 89.29: CGST 5.357 + SGST 5.357 = 10.71
  await app.assertVisible('xpath=//div[normalize-space(text())="CGST"]/following-sibling::div[1][contains(normalize-space(.),"5.357")]');
  // Ctrl+R again
  await app.press('Control+r');
  await app.sleep(3);
  // Back to exclusive: 112.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(normalize-space(.),"112.00")]');
  await app.screenshot('TC_CPUR_027');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close the unsaved purchase
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Close the party list of the next new bill
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close the empty bill
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.sleep(2);
  });
});
