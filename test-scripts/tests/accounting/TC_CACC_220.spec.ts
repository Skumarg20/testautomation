// TC_CACC_220: Typed narration after the auto part is kept when the bill adjustment is changed
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p3
// Tags: trade:all, accounting, edit, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Receipt -> adjust bill A -> type extra narration after the auto text -> re-open adjustment and pick bill B -> Save
//   - KB: reviewer-notes-voucher-web.md (inserts the separator; if the remark already has the separator, only the auto part is replaced)
// Expected:
//   - Auto part changes to 'Agst: B'; the user's own text is kept
// Destructive: yes
// spec-hash: 56d87a10e70cc7d3
import { test, expect } from '../../lib/fixtures';

test('Typed narration after the auto part is kept when the bill adjustment is changed → in QA Billing General → pick QA_Party_Debtor → save → Auto part changes to \'Agst: B\'; the user\'s own text is kept', { tag: ['@TC_CACC_220', '@p3', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_220', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Number of the test bill
  await app.readValue('[formcontrolname="entryNo"]', 'b1');
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  await app.sleep(2);
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('4', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '4');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  // Bill value 400.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"400.00")]');
  await app.clickText('Bill No.');
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.sleep(2);
  // SAVE in Mode Of Payment if the window shows
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Bill saved
  await app.waitText('Select Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Number of the test bill
  await app.readValue('[formcontrolname="entryNo"]', 'b2');
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  await app.sleep(2);
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('4', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '4');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  // Bill value 400.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"400.00")]');
  await app.clickText('Bill No.');
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.sleep(2);
  // SAVE in Mode Of Payment if the window shows
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Bill saved
  await app.waitText('Select Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New receipt
  await app.press('Alt+r');
  await app.waitText('Receipt Voucher');
  await app.sleep(4);
  // Receipt Mode Cash Account
  await app.press('Enter');
  await app.sleep(1.5);
  // Open the ledger list
  await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open the ledger list' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('4', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 400
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // Short amount 0
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Tick bill {ctx.b1}
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="cus_invoiceNo" and normalize-space()="{ctx.b1}"]]//span[contains(@class,"checkbox")]', { insideModal: true });
  await app.sleep(1);
  // Adjusted Amount 400.00
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space(text())="Adjusted Amount"]/following::*[contains(normalize-space(),"400.00")][1]');
  // Save the adjustment
  await app.press('F10');
  await app.sleep(3);
  // Auto narration (Agst: A)
  await app.readValue('[formcontrolname="remark"]', 'nar1');
  await app.click('[formcontrolname="remark"]');
  await app.press('End', { target: '[formcontrolname="remark"]' });
  await app.press(' ', { target: '[formcontrolname="remark"]' });
  await app.press('Q', { target: '[formcontrolname="remark"]' });
  await app.press('A', { target: '[formcontrolname="remark"]' });
  await app.press(' ', { target: '[formcontrolname="remark"]' });
  await app.press('e', { target: '[formcontrolname="remark"]' });
  await app.press('x', { target: '[formcontrolname="remark"]' });
  await app.press('t', { target: '[formcontrolname="remark"]' });
  await app.press('r', { target: '[formcontrolname="remark"]' });
  await app.press('a', { target: '[formcontrolname="remark"]' });
  await app.press(' ', { target: '[formcontrolname="remark"]' });
  await app.press('n', { target: '[formcontrolname="remark"]' });
  await app.press('o', { target: '[formcontrolname="remark"]' });
  await app.press('t', { target: '[formcontrolname="remark"]' });
  await app.press('e', { target: '[formcontrolname="remark"]' });
  await app.sleep(1);
  // Back to the amount
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]');
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Tick bill {ctx.b1}
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="cus_invoiceNo" and normalize-space()="{ctx.b1}"]]//span[contains(@class,"checkbox")]', { insideModal: true });
  await app.sleep(1);
  // Tick bill {ctx.b2}
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="cus_invoiceNo" and normalize-space()="{ctx.b2}"]]//span[contains(@class,"checkbox")]', { insideModal: true });
  await app.sleep(1);
  // Adjusted Amount 400.00
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space(text())="Adjusted Amount"]/following::*[contains(normalize-space(),"400.00")][1]');
  await app.press('F10');
  await app.sleep(3);
  // Narration after the change
  await app.readValue('[formcontrolname="remark"]', 'nar2');
  // Auto part now Agst bill B
  await app.assertVisible('xpath=//textarea[@formcontrolname="remark"][contains(.,"{ctx.b2}") or contains(@ng-reflect-model,"{ctx.b2}")]');
  // Typed text kept
  await app.assertVisible('xpath=//textarea[@formcontrolname="remark"][contains(.,"QA extra note") or contains(@ng-reflect-model,"QA extra note")]');
  await app.screenshot('TC_CACC_220');
  // Save the receipt
  await app.press('F10');
  await app.waitText('Receipt Voucher Saved Successfully');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
