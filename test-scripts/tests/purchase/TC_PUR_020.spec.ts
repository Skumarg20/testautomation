// TC_PUR_020: Return against a bill with a real supplier: Purchase > Return > Create, enter date, party, choose Bill No. in the bill-details step;...
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase-return-debit-note.md PRD-01 (KB careportal_enriched_v5.csv#863287e1 (How to do Purchase Return))
//   - Group: J14a Purchase return (Purchase > Return)
//   - Scenario: Return against a bill with a real supplier: Purchase > Return > Create, enter date, party, choose Bill No. in the bill-details step; software picks the entry amount of that bill; tick items, Enter, Save
// Expected:
//   - Items of the bill load into the return; qty and rate are editable; the return is created and appears in "Purchase Return Debit Note List". Total equals sum of returned lines
// Destructive: yes
// spec-hash: dc88fe611504c1bd
import { test, expect } from '../../lib/fixtures';

test('Return against a bill with a real supplier: Purchase > Return > Create, enter d… → in QA Mobile Trade → go to /dashboard → Items of the bill load into the return; qty and rate are editable; th…', { tag: ['@TC_PUR_020', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_020', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Mobile Trade');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Purchase Bill List (today)
  await app.openScreen('purchase_list');
  await app.sleep(3);
  // Today's purchase count: makes this run's supplier invoice no. unique
  await app.readValue('xpath=//div[normalize-space(text())="No.Of Bills"]/following-sibling::div[1]', 'n');
  await app.goto('/dashboard');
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
  // Supplier invoice no. QAPR<date>-<n>
  await app.fill('xpath=//input[starts-with(@id,"txtentryNo")]', 'QAPR{today}-{ctx.n}');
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
  await app.press('5');
  await app.sleep(2);
  // Take QA_Item_GST5
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 7
  await app.press('7', { target: '#txt-quantity-0' });
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Free 0
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.press('4', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  // Rate 41
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.5);
  await app.assertValue('#txt-salePurchaseRate-0', '41');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  // Disc: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Purchase 7 x 41 = 287.00
  await app.assertVisible('xpath=//*[normalize-space(text())="Invoice Value :"]/following::*[contains(normalize-space(text()),"287.00")][1]');
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  await app.waitText('Bill Adjustment');
  await app.sleep(1);
  // Save (Bill Adjustment)
  await app.press('F10');
  await app.sleep(2);
  // Confirm 'amount will be transferred into New Ref' (shown sometimes)
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Save in Bill Adjustment if it is still open
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Proceed (if asked again)
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  // Saved: a new purchase bill opens
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.press('Escape');
  await app.sleep(1);
  await app.closeForm();
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Purchase > Return > Create
  await app.openScreen('purchase_return');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Entry date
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
  await app.sleep(1);
  await app.assertValue('#returnOfBill', 'Single');
  // Bill No. = this run's purchase
  await app.fill('#txtbillNo', 'QAPR{today}-{ctx.n}', { insideModal: true });
  await app.press('Enter', { target: '#txtbillNo' });
  await app.sleep(2);
  // Software picks the bill amount 287.00
  await app.assertValue('#txttotaliteminvoice', '287.00');
  // Ok
  await app.click('xpath=//ngb-modal-window//button[@id="ok"]', { insideModal: true });
  await app.waitText('Loading Bills');
  await app.sleep(1.5);
  // The bill's item is offered
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and contains(.,"QA_Item_GST5")]');
  await app.screenshot('TC_PUR_020_loading');
  // Qty of this bill: 7 + 0
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and contains(.,"QA_Item_GST5")]//div[@col-id][normalize-space(translate(.," "," "))="7 + 0"]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(2);
  // Bill line qty 7.00
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"7.00")]');
  // Return total = 287.00 (sum of returned lines)
  await app.assertVisible('xpath=//*[normalize-space(text())="Invoice Value :"]/following::*[contains(normalize-space(text()),"287.00")][1]');
  await app.screenshot('TC_PUR_020');
  await app.press('F10');
  await app.sleep(2.5);
  await app.press('F10');
  await app.waitText('Bill Adjustment');
  await app.sleep(1);
  // Save the return
  await app.press('F10');
  await app.sleep(2);
  // Confirm New Ref (shown sometimes)
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Save in Bill Adjustment if it is still open
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Proceed (if asked again)
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  // Saved: a new return opens (Select Party)
  await app.waitText('Select Party', { note: 'Saved: a new return opens (Select Party)' });
  await app.sleep(1);
  await app.cleanup(async () => {
    // Clean-up: Close the serial window if open
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.sleep(3);
    // Close the bill without saving
    await app.closeForm({ optional: true });
    // Yes, exit without saving
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Side menu: Sale group
  await app.click('xpath=//li[contains(@class,"grandParent")][.//a[@title="Return" and starts-with(@id,"menu-2-")]]/a[contains(@class,"dropdown-toggle")]');
  await app.sleep(1);
  // Side menu: Purchase group
  await app.click('xpath=//li[contains(@class,"grandParent")][.//a[@title="Return" and starts-with(@id,"menu-3-")]]/a[contains(@class,"dropdown-toggle")]');
  await app.sleep(1);
  // Purchase > Return list
  await app.click('xpath=//a[@title="Return" and starts-with(@id,"menu-3-")]');
  await app.waitText('Purchase Return');
  await app.sleep(2);
  // The return (QA_Supplier, 287.00) is in the Purchase Return Debit Note list
  await app.assertVisible('xpath=//div[@role="row" and @row-index and contains(.,"QA_Supplier") and contains(.,"287.00")]');
  await app.screenshot('TC_PUR_020_list');
});
