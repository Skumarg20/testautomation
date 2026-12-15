// TC_PUR_070: Odd paise base (333.33 x 5%, 250.10 x 5%, 0.50 x 5%)
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, boundary, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase.md PU-06 (table; D5 UNVERIFIED, skip DIFF rows)
// Expected:
//   - Table rows incl. DIFF flags; D5
// Destructive: yes
// spec-hash: d9667d466fcd0479
import { test, expect } from '../../lib/fixtures';

test('Odd paise base (333.33 x 5%, 250.10 x 5%, 0.50 x 5%) → in QA GST Computer Hardware → Table rows incl. DIFF flags; D5', { tag: ['@TC_PUR_070', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_070', createsData: false });
  await app.useCompany('QA GST Computer Hardware');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true, note: 'Pick QA_Supplier' });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  // Party QA_Supplier selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Supplier invoice no.
  await app.fill('[formcontrolname="entryNo"]', 'QA-070-1');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('#txt-itemLinkID-0');
  // Type QA_Item_GST5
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
  await app.press('5');
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST5"]');
  await app.press('Enter');
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Free 0
  await app.press('Enter');
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Rate 333.33
  await app.press('3');
  await app.press('3');
  await app.press('3');
  await app.press('.');
  await app.press('3');
  await app.press('3');
  await app.press('Enter');
  await app.sleep(1);
  // Disc: none
  await app.press('Enter');
  await app.sleep(2);
  // Goods Value 333.33
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Goods Value")]/following::*[contains(normalize-space(.),"333.33")][1]');
  // CGST 8.33
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(normalize-space(.),"8.33")][1]');
  // SGST 8.33
  await app.assertVisible('xpath=//*[normalize-space()="SGST"]/following::*[contains(normalize-space(.),"8.33")][1]');
  // No IGST row for intra-state supplier
  await app.assertNoText('IGST');
  // Invoice Value 349.996 (shown 349.99x / 350.00)
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"349.99") or contains(normalize-space(.),"350.00")]');
  await app.screenshot('TC_PUR_070_333');
  // Rate cell
  await app.dblclick('xpath=(//div[@row-index="0"]//div[@col-id="salePurchaseRate"])[1]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 250.10
  await app.press('2');
  await app.press('5');
  await app.press('0');
  await app.press('.');
  await app.press('1');
  await app.press('0');
  await app.sleep(0.5);
  await app.assertValue('#txt-salePurchaseRate-0', '250.10');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  // Disc: none
  await app.press('Enter');
  await app.sleep(2);
  // Goods Value 250.10
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Goods Value")]/following::*[contains(normalize-space(.),"250.10")][1]');
  // CGST 6.25
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(normalize-space(.),"6.25")][1]');
  // SGST 6.25
  await app.assertVisible('xpath=//*[normalize-space()="SGST"]/following::*[contains(normalize-space(.),"6.25")][1]');
  // Invoice Value 262.606
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"262.6") or contains(normalize-space(.),"263.00")]');
  await app.screenshot('TC_PUR_070_250');
  // Rate cell
  await app.dblclick('xpath=(//div[@row-index="0"]//div[@col-id="salePurchaseRate"])[1]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 0.50
  await app.press('0');
  await app.press('.');
  await app.press('5');
  await app.press('0');
  await app.sleep(0.5);
  await app.assertValue('#txt-salePurchaseRate-0', '0.50');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  // Disc: none
  await app.press('Enter');
  await app.sleep(2);
  // 0-rate question if shown
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Goods Value 0.50
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Goods Value")]/following::*[contains(normalize-space(.),"0.50")][1]');
  // CGST 0.01
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(normalize-space(.),"0.01")][1]');
  // SGST 0.01
  await app.assertVisible('xpath=//*[normalize-space()="SGST"]/following::*[contains(normalize-space(.),"0.01")][1]');
  await app.screenshot('TC_PUR_070_050');
  await app.cleanup(async () => {
    // Esc: leave the bill (or close a popup/panel)
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of a new empty bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Second bill tab, if any
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // On the dashboard
    await app.waitText('Net Sale');
  });
});
