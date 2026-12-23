// TC_CSAL_095: Convert a single challan from the Sale Challan list into a bill
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, challan, conversion, passed
// Preconditions:
//   - Data: pending QA_ challan
//   - Manual steps: Sale > Challan list -> action -> Convert to bill -> Save
//   - KB: jira:MBC-3652; sales-purchase/10 2.2 (isDirectChallanConvert pre-fills party, MR, bill type, store)
//   - Setting: Sale Challan = Yes in Control Room (default here is No; the verifier set Yes for the run and put it back to No afterwards)
//   - Data: the steps save a Cash Account challan of QA_Item_GST5 7 x 50 = 350.00 and convert the newest pending 350.00 challan into a bill (one saved bill per run)
//   - Navigation: Sale > Challan list opened through the side menu (hamburger, Sale, Challan); the 'Sale' group toggles, so start from a fresh session/dashboard
// Expected:
//   - Sale Bill opens pre-filled with party and challan items; after save the challan is Converted
// Destructive: yes
// spec-hash: 6fd274ca511a0bba
import { test, expect } from '../../lib/fixtures';

test('Convert a single challan from the Sale Challan list into a bill → in QA Billing General → pick QA_Item_GST5 → save → Sale Bill opens pre-filled with party and challan items; after save t…', { tag: ['@TC_CSAL_095', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_095', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['Sale Challan = Yes in Control Room'] });
  // Precondition: Sale Challan = Yes in Control Room
  await app.ensureSetting('Sale Challan = Yes in Control Room', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.assertSetting('Sale Challan = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale challan
  await app.press('Alt+C');
  await app.waitText('Challan No.');
  await app.sleep(4);
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.clickText('QA_Item_GST5', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  // 7 x 50 = 350.00
  await app.press('7', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1);
  // Leave the grid
  await app.clickText('Challan No.');
  await app.press('F10');
  await app.sleep(2);
  // Save the challan
  await app.press('F10');
  await app.waitText('Select Format');
  // Close the Print window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  // Close the next blank challan
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Open the side menu
  await app.click('xpath=//span[contains(@class,"lft-toggle-bar")]');
  await app.sleep(1.5);
  // Sale group
  await app.clickText('Sale');
  await app.sleep(1.5);
  // Sale > Challan (list)
  await app.click('xpath=//a[starts-with(@id,"menu-2-1-")]');
  await app.waitText('Sale Challan List');
  await app.sleep(3);
  // Collapse the side menu again
  await app.click('xpath=//span[contains(@class,"lft-toggle-bar")]');
  // Today's pending challan of 350.00
  await app.assertVisible('xpath=//div[@row-index][.//div[contains(.,"350.00")]]');
  // Remember the challan number
  await app.readValue('xpath=(//div[@row-index][.//div[contains(.,"350.00")]])[last()]//div[@col-id="entryNo"]', 'ch');
  // Action menu of that challan
  await app.click('xpath=(//div[@row-index][.//div[contains(.,"350.00")]])[last()]//button[last()]');
  await app.clickText('Convert To Bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Bill pre-filled with the challan party
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // and the challan item
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
  // 7 x 50
  await app.assertText('350.00');
  await app.screenshot('TC_CSAL_095');
  // Leave the grid
  await app.clickText('Bill No.');
  await app.press('F10');
  await app.sleep(2);
  // Save the bill
  await app.press('F10');
  await app.waitText('Select Format');
  // Close the Print window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(3);
  // Back on the challan list
  await app.waitText('Sale Challan List');
  await app.sleep(2);
  // Challan {ctx.ch} is converted (no longer pending)
  await app.assertNotVisible('xpath=//div[@row-index][.//div[@col-id="entryNo" and contains(.,"{ctx.ch}")]]');
});
