// TC_CSAL_159: Indicate if Billing Rate is Zero = Indicate on Item and Bill warns at item and again at save
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, rate, passed
// Preconditions:
//   - Settings: Indicate if Billing Rate is Zero = Indicate on Item and Bill
//   - Data: item with rate 0
//   - KB: careportal:296772
//   - Settings: set by the steps in the Sale Bill Settings panel (Advance Setting > Indicate if Billing Rate is Zero, #IndicateIfBillingRateIsZero; was No, put back to No by always steps)
//   - Data: QA_Item_Rate0 (sale rate 0), party QA_Party_Debtor; the bill is never saved
// Expected:
//   - Indication after selecting the item and again on Save; with 'Indicate on Item' only after selecting the item
// Destructive: yes
// spec-hash: f25f5e4bcba7e830
import { test, expect } from '../../lib/fixtures';

test('Indicate if Billing Rate is Zero = Indicate on Item and Bill warns at item and… → in QA Automobile → open Sale Bill → save → Indication after selecting the item and again on Save; with \'Indicate…', { tag: ['@TC_CSAL_159', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_159', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Automobile', { preconds: ['Indicate if Billing Rate is Zero = Indicate on Item and Bill'] });
  // Precondition: Indicate if Billing Rate is Zero = Indicate on Item and Bill
  await app.ensureSetting('Indicate if Billing Rate is Zero = Indicate on Item and Bill', { optionalEnv: true });
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Sale > Bill (new)
  await app.openScreen('sale_bill');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Party QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Bill Settings icon
  await app.click('xpath=//a[contains(@class,"pop-icon") and @title="Setting"]');
  await app.sleep(2);
  // Advance Setting tab
  await app.clickText('Advance Setting');
  await app.sleep(1.5);
  // Indicate if Billing Rate is Zero = Indicate On Item and Bill
  await app.select('#IndicateIfBillingRateIsZero', 'Indicate On Item and Bill');
  await app.sleep(1.5);
  await app.assertValue('#IndicateIfBillingRateIsZero', 'Indicate On Item and Bill');
  // Close the settings panel (applies at once)
  await app.press('Escape');
  await app.sleep(2.5);
  // Product cell of line 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.sleep(1);
  // Open the item list
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open the item list' });
  await app.waitText('Select Item');
  // Item with sale rate 0
  await app.fill('input#searchItems', 'QA_Item_Rate0', { insideModal: true });
  await app.sleep(2.5);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(2.5);
  // Line 1 is QA_Item_Rate0
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_Rate0")]');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(2);
  // Cursor on the rate (0)
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  // Accept rate 0
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  // Indication at the item: zero rate warning
  await app.waitText('Are you sure you want to go with 0 rate?');
  await app.screenshot('TC_CSAL_159_item');
  // Yes - keep rate 0
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(1.5);
  // Save
  await app.press('F10');
  // Indication again at save
  await app.waitText('1 items has rate value 0. Accept?');
  await app.screenshot('TC_CSAL_159_save');
  // No - back to the bill (not saved)
  await app.click('#btnNo', { insideModal: true });
  await app.sleep(1.5);
  // Bill Settings icon
  await app.click('xpath=//a[contains(@class,"pop-icon") and @title="Setting"]');
  await app.sleep(2);
  await app.clickText('Advance Setting');
  await app.sleep(1.5);
  // Now 'Indicate On Item' only
  await app.select('#IndicateIfBillingRateIsZero', 'Indicate On Item');
  await app.sleep(1.5);
  await app.press('Escape');
  await app.sleep(2.5);
  // Save again
  await app.press('F10');
  // Goes straight to Mode Of Payment: no zero-rate warning at save
  await app.assertVisible('#BalanceAdjusted');
  // No 'rate value 0' question
  await app.assertNotVisible('xpath=//ngb-modal-window//*[contains(text(),"rate value 0")]');
  // Close Mode Of Payment (bill not saved)
  await app.press('Escape');
  await app.sleep(1.5);
  await app.cleanup(async () => {
    // Clean-up: settings icon
    await app.click('xpath=//a[contains(@class,"pop-icon") and @title="Setting"]');
    await app.sleep(2);
    await app.clickText('Advance Setting');
    await app.sleep(1.5);
    // Put the setting back to No
    await app.select('#IndicateIfBillingRateIsZero', 'No');
    await app.sleep(1.5);
    await app.assertValue('#IndicateIfBillingRateIsZero', 'No');
    await app.press('Escape');
    await app.sleep(2.5);
    // Close the bill without saving
    await app.click('role=button:Close');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
