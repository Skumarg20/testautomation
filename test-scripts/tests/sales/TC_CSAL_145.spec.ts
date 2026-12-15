// TC_CSAL_145: Cancel a bill with a reason
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, cancel, app_defect
// Preconditions:
//   - Manual steps: open QA_ bill -> Cancel -> reason 'QA test' -> Save -> Yes
//   - KB: careportal:308173; AlertMsg.canceSaleBilldonfirm 'Are you sure you want to cancel the selected Record?'
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - Confirmation asked; bill is marked cancelled in the list, keeps its number, and its value no longer counts in party balance
// Known issue: yes
// Destructive: yes
// spec-hash: 1fe19523ce96716e
import { test, expect } from '../../lib/fixtures';

test('Cancel a bill with a reason → in QA Garment → open Sale Bill → pick QA_Party_Debtor → pick QA_Item_GST5 → save → Confirmation asked; bill is marked cancelled in the list, keeps its n…', { tag: ['@TC_CSAL_145', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_145', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  await app.openScreen('sale_bill');
  await app.sleep(3);
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Control+a');
  await app.fill('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  await app.waitText('Select Party');
  await app.sleep(2);
  // QA_Party_Debtor balance before the bill
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="LedgerName" and normalize-space()="QA_Party_Debtor"]]//div[@col-id="0"]', 'bal0', { note: 'QA_Party_Debtor balance before the bill' });
  // Take QA_Party_Debtor
  await app.press('Enter');
  await app.sleep(2);
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_GST5"]', { insideModal: true });
  // Take QA_Item_GST5 (rate 50)
  await app.press('Enter');
  await app.sleep(2);
  // Qty cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  // Quantity 9 (9 x 50 = 450)
  await app.press('9');
  await app.press('Enter');
  await app.sleep(2);
  // Invoice Value 450.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"450.00")]');
  // Bill number
  await app.readValue('[formcontrolname="entryNo"]', 'bn');
  // Save
  await app.press('F10');
  await app.sleep(3);
  // Mode Of Payment window (credit bill): SAVE without payment, if it shows
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE" or normalize-space()="Save"]', { optional: true, insideModal: true });
  await app.waitText('Select Format');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  // Sale bill list
  await app.press('Alt+m');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('GST Invoice List');
  await app.sleep(4);
  // New bill listed, 450.00
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"{ctx.bn}")][contains(.,"450.00")]');
  // Select our bill
  await app.click('xpath=//div[@role="row"][contains(.,"{ctx.bn}")][contains(.,"450.00")]//div[@col-id][3]', { note: 'Select our bill' });
  // Open it (Selected Sale Bill)
  await app.press('Enter');
  await app.sleep(3);
  await app.sleep(5);
  // Selected Sale Bill loaded (450.00)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"450.00")]');
  await app.assertValue('[formcontrolname="entryNo"]', '{ctx.bn}');
  // Cancel
  await app.click('role=button:Cancel');
  await app.waitText('Enter Valid reason');
  await app.click('#txtreason', { insideModal: true });
  // Reason 'QA test'
  await app.press('Q');
  await app.press('A');
  await app.press('Space');
  await app.press('t');
  await app.press('e');
  await app.press('s');
  await app.press('t');
  await app.assertValue('#txtreason', 'QA test');
  // Save
  await app.click('#btn-Save', { insideModal: true });
  // Confirmation asked
  await app.waitText('Are you sure you want to cancel the selected Record?');
  await app.clickText('Yes', { insideModal: true });
  await app.sleep(4);
  await app.waitText('GST Invoice List');
  await app.sleep(2);
  // Bill keeps its number and shows ---Canceled---
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"{ctx.bn}")][contains(.,"Canceled")]');
  // Its amount is no longer shown
  await app.assertNotVisible('xpath=//div[@role="row"][contains(.,"{ctx.bn}")][contains(.,"450.00")]');
  await app.screenshot('TC_CSAL_145_list');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.openScreen('sale_bill');
  await app.sleep(3);
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Control+a');
  await app.fill('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.screenshot('TC_CSAL_145');
  // QA_Party_Debtor balance is the same as before the cancelled bill
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="LedgerName" and normalize-space()="QA_Party_Debtor"]]//div[@col-id="0"][normalize-space()="{ctx.bal0}"]', { note: 'QA_Party_Debtor balance is the same as before the cancelled bill' });
  await app.cleanup(async () => {
    await app.press('Enter', { optional: true });
    await app.sleep(1);
    // Esc Close the empty bill
    await app.clickText('Close', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
