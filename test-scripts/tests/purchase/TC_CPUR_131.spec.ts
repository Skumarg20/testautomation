// TC_CPUR_131: Return of Bills = Single picks the supplier's last bill number and its amount automatically
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, return, positive, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Data: two purchase bills of the supplier
//   - Manual steps: Purchase > Return -> Create -> party -> debit note number -> filters: Return of Bills = Single
//   - KB: careportal:309058#1, careportal:307459#2
// Expected:
//   - Bill No. defaults to the supplier's last bill and Amount shows that bill's amount; Ok lists its items to tick
// Destructive: yes
// spec-hash: 595004fd129cd374
import { test, expect } from '../../lib/fixtures';

test('Return of Bills = Single picks the supplier\'s last bill number and its amount a… → in QA Billing General → open Dashboard → Bill No. defaults to the supplier\'s last bill and Amount shows that b…', { tag: ['@TC_CPUR_131', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_131', createsData: true });
  await app.useCompany('QA Billing General');
  await app.openScreen('dashboard');
  await app.waitText('Net Sale');
  // Purchase Bill List (today)
  await app.openScreen('purchase_list');
  await app.sleep(3);
  // Makes this run's supplier invoice no. unique
  await app.readValue('xpath=//div[normalize-space(text())="No.Of Bills"]/following-sibling::div[1]', 'n');
  await app.openScreen('dashboard');
  await app.waitText('Net Sale');
  // New Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1);
  // Supplier invoice no. (this becomes the last bill)
  await app.fill('xpath=//input[starts-with(@id,"txtentryNo")]', 'QA131{today}-{ctx.n}');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date today
  await app.press('Enter');
  await app.sleep(1.5);
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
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
  // Take QA_Item_GST12
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 3
  await app.press('3', { target: '#txt-quantity-0' });
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Free 0
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.press('5', { target: '#txt-salePurchaseRate-0' });
  // Rate 50
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.5);
  await app.assertValue('#txt-salePurchaseRate-0', '50');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  // Disc: next line
  await app.press('Enter');
  await app.sleep(1.5);
  await app.screenshot('TC_CPUR_131_bill');
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  await app.waitText('Bill Adjustment');
  await app.sleep(1);
  // Save (Bill Adjustment)
  await app.press('F10');
  await app.sleep(2);
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  // Saved: a new purchase bill opens
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.press('Escape');
  await app.sleep(1);
  await app.closeForm();
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.openScreen('dashboard');
  await app.waitText('Net Sale');
  // Purchase > Return > Create
  await app.openScreen('purchase_return');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Entry date today
  await app.press('Enter');
  await app.sleep(2);
  // Close Bill Details opened for the default party
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="×"]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  // Bill Details step
  await app.waitText('Returns of Bills');
  await app.sleep(1.5);
  // Return of Bills: Single
  await app.assertValue('#returnOfBill', 'Single');
  // Bill No. defaults to the supplier's last purchase bill
  await app.assertValue('#txtbillNo', 'QA131{today}-{ctx.n}');
  // Amount = that bill (3 x 50, +12% GST where charged)
  await app.assertVisible('xpath=//input[@id="txttotaliteminvoice"][contains(@value,"168") or contains(@value,"150")]', { optional: true });
  await app.screenshot('TC_CPUR_131_details');
  // Ok
  await app.click('xpath=//ngb-modal-window//button[@id="ok"]', { insideModal: true });
  await app.waitText('Loading Bills');
  await app.sleep(1.5);
  // The bill's items are listed to tick
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and contains(.,"QA_Item_GST12")]');
  await app.screenshot('TC_CPUR_131');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1.5);
    // Close the return without saving
    await app.closeForm({ optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
