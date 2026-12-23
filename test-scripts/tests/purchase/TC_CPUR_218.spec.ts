// TC_CPUR_218: Supplier outstanding of a partly paid purchase bill equals bill amount minus amount paid
// Source YAML: test-cases/trades/common_purchase_stock.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: purchase   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Mode of Payment required in Purchase = Yes (QA baseline No for every company; set by the test, put back after it)
//   - Data: QA_Supplier_Reg (bill-by-bill supplier with payable outstanding in QA GST Billing General, used by TC_CACC_157);
//     QA_Item_Nil (0% GST, used by TC_ACC_067 in QA GST Billing General) so the bill value is exactly qty x rate
//   - Manual steps: purchase bill 2,000 -> MOP cash 500 -> Save -> outstanding payable report
// Expected:
//   - Outstanding for the bill shows total 2,000 and balance 1,500
// Sources: backend/knowledge/control_room.yaml (4321 'Mode of Payment required in Purchase', qa all No);
//   backend/knowledge/accounts.yaml Outstanding Report (balance = totalAmount - receiveAmount); codekb sales-purchase/11 H1;
//   specs copied: test-scripts/tests/purchase/TC_CPUR_020 (MOP window #txt-amount-0, SAVE), TC_CPUR_075 (purchase entry, list delete),
//   test-scripts/tests/accounting/TC_CACC_157 (Alt+O > Payable, bill-wise outstanding), TC_ACC_073 (BillAmt / Outstanding columns)
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';

async function home(app: App) {
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
}

async function purchaseList(app: App) {
  await home(app);
  // Side menu: fold the other group, open Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Bill list
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Bill"]');
  await app.waitText('Purchase Bill List');
  await app.sleep(3);
}

test('Partly paid purchase bill outstanding → QA GST Billing General → Mode of Payment in Purchase = Yes → purchase bill QA_Supplier_Reg 20 x QA_Item_Nil @100 = 2,000 → Mode of Payment cash 500 → Save → Alt+O Payable → bill row: Bill Amt 2,000, Outstanding 1,500', { tag: ['@TC_CPUR_218', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_218', createsData: true });
  await app.useCompany('QA GST Billing General');
  // Mode of Payment window on purchase save (put back after the test)
  await app.ensureSetting('Mode of Payment required in Purchase = Yes');
  await home(app);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier_Reg', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier_Reg');
  // Invoice No. new every run
  await app.fill('input[id^="txtentryNo"]', 'QA218-{now}');
  await app.readValue('input[id^="txtentryNo"]', 'inv');
  await app.press('Enter');
  await app.sleep(1.5);
  // Invoice Date: today
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_Nil', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_Nil")]');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 20
  await app.fill('#txt-quantity-0', '20', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 100
  await app.fill('#txt-salePurchaseRate-0', '100', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Invoice Value 2,000.00 = 20 x 100 at 0% GST
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(translate(.,",",""),"2000.00")]');
  // Save: F10 (the first may stop on Bill Value)
  await app.press('F10');
  await app.sleep(2.5);
  await app.press('F10', { unlessText: 'Mode Of Payment' });
  // Mode of Payment window
  await app.waitText('Mode Of Payment');
  await app.press('Control+a', { target: '#txt-amount-0', insideModal: true });
  // Cash row 500 (partial payment)
  await app.fill('#txt-amount-0', '500', { insideModal: true });
  await app.press('Enter', { target: '#txt-amount-0', insideModal: true });
  await app.sleep(1.5);
  await app.click('role=button:SAVE', { insideModal: true });
  await app.sleep(2);
  // Bill-by-bill supplier: the remaining 1,500 goes to a new reference
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.waitText('Purchase Bill saved successfully');
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await home(app);
  // Party Wise Outstanding (Alt+O), payable side
  await app.press('Alt+o');
  await app.clickText('Payable', { optional: true });
  await app.waitText('QA_Supplier_Reg');
  await app.sleep(3);
  await app.click('xpath=//div[@role="row"]//div[@col-id="LedgerName" and normalize-space(.)="QA_Supplier_Reg"]');
  await app.sleep(1);
  // Bill-wise outstanding of the supplier
  await app.press('Enter');
  await app.waitText('Due Date');
  await app.sleep(3);
  // Bill Amt 2,000
  await app.assertVisible('xpath=//div[@role="row"][contains(normalize-space(.),"{ctx.inv}")]//div[@col-id="BillAmt" and starts-with(translate(normalize-space(.),",",""),"2000")]');
  // Outstanding 1,500 = 2,000 - 500 paid
  await app.assertVisible('xpath=//div[@role="row"][contains(normalize-space(.),"{ctx.inv}")]//div[@col-id="Outstanding" and starts-with(translate(normalize-space(.),",",""),"1500")]');
  await app.screenshot('TC_CPUR_218');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    await purchaseList(app);
    // Delete the test bill (row menu > Delete)
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="{ctx.inv}"]])[1]//div[@col-id="tmp_LedgerName"]', { optional: true });
    await app.sleep(1);
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="{ctx.inv}"]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]', { optional: true });
    await app.sleep(2);
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.clickText('Yes', { optional: true, insideModal: true });
    await app.sleep(4);
    await home(app);
  });
});
