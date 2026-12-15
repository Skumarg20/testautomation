// TC_PUR_006: After Mode Of Pament OR GST Summary
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md PC-041 (Purchase checklist row 41)
//   - Group: GST and tax
//   - Needs: any trade
// Expected:
//   - Before saving, F10 opens the GST Summary: the item's HSN row shows the GST applied (12%: CGST 6% + SGST 6% on taxable 300.00 = 18.00 + 18.00) and the same total as the bill (336.00)
// spec-hash: a2d60410d65e3ae5
import { test, expect } from '../../lib/fixtures';

test('After Mode Of Pament OR GST Summary → in QA GST Computer Hardware → save → Before saving, F10 opens the GST Summary: the item\'s HSN row shows th…', { tag: ['@TC_PUR_006', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_006', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Computer Hardware');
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
  await app.fill('[formcontrolname="entryNo"]', 'QA-06-{now}');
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
  // Qty 2
  await app.press('2');
  await app.press('Enter');
  await app.sleep(1);
  // Free: none
  await app.press('Enter');
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Purchase rate 150
  await app.press('1');
  await app.press('5');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Disc: none
  await app.press('Enter');
  await app.sleep(2);
  // 2 x 150 = 300 + 12% = 336.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(normalize-space(.),"336.00")]');
  // Tax Info CGST 18.000
  await app.assertVisible('xpath=//div[normalize-space(text())="CGST"]/following-sibling::div[1][contains(normalize-space(.),"18.000")]');
  // Tax Info SGST 18.000
  await app.assertVisible('xpath=//div[normalize-space(text())="SGST"]/following-sibling::div[1][contains(normalize-space(.),"18.000")]');
  // F10: GST Summary before saving
  await app.press('F10');
  await app.waitText('GST Summary');
  await app.sleep(2);
  // HSN 12345678 row: Taxable (T), CGST 6% + SGST 6%
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"GST Summary")]//div[@role="row"][.//div[@col-id="cus_ItemHSN"][contains(.,"12345678")]][.//div[@col-id="te"][normalize-space()="T"]][.//div[@col-id="cgst"][contains(.,"6.000")]][.//div[@col-id="sgst"][contains(.,"6.000")]]');
  // Taxable 300.00, CGST 18.00, SGST 18.00, amount 336.00 = the bill
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"GST Summary")]//div[@role="row"][.//div[@col-id="cus_ItemHSN"][contains(.,"12345678")]][.//div[@col-id="taxable"][contains(.,"300.00")]][.//div[@col-id="cgstamt"][contains(.,"18.00")]][.//div[@col-id="sgstamt"][contains(.,"18.00")]][.//div[@col-id="amt"][contains(.,"336.00")]]');
  await app.screenshot('TC_PUR_006');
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
