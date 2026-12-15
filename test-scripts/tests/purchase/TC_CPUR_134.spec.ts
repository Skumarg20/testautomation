// TC_CPUR_134: Supplier outstanding after a bill of 5,000, two returns 1,000 + 1,500 and a 1,000 payment
// Source YAML: test-cases/trades/common_purchase_stock.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: purchase   Priority: p1   Category: CORE
// Preconditions:
//   - Data: QA_ supplier with no other entries -> the test uses QA_Supplier_Reg (bill-by-bill, QA GST Billing General) and
//     checks only the rows of its own bill (Invoice No. QA134-{now}); QA_Item_Nil (0% GST) so values are exactly qty x rate
//   - Manual steps: purchase bill 5,000 -> return 1 = 1,000 -> return 2 = 1,500 -> modify the bill and adjust both returns
//     -> pay 1,000 by MOP -> outstanding report
//   - KB: jira:MBC-17508
// Expected:
//   - Supplier outstanding for the bill = 5,000 - 1,000 - 1,500 - 1,000 = 1,500
// Sources: specs copied: test-scripts/tests/purchase/TC_CPUR_075 (purchase entry/delete), test-scripts/tests/accounting/TC_ACC_061 (Purchase >
//   Return (+), Returns of Bills = Manual), TC_CACC_157 (Bill Adjustment tick with Space, Payment voucher Ctrl+F2, Alt+O
//   Payable), TC_ACC_073 (bill-wise outstanding columns BillAmt / Outstanding); backend/knowledge/accounts.yaml (Bill Adjustment,
//   Outstanding Report)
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

async function purchaseMenu(app: App, title: 'Bill' | 'Return', plus: boolean) {
  await home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  if (plus) await app.click(`xpath=//a[starts-with(@id,"menu-3-") and @title="${title}"]/following-sibling::a[contains(@class,"addLInks")]`);
  else await app.click(`xpath=//a[starts-with(@id,"menu-3-") and @title="${title}"]`);
  await app.sleep(3);
}

// Manual purchase return of qty x 100 of QA_Item_Nil to QA_Supplier_Reg, adjusted against the test bill when the
// Bill Adjustment window opens; Dr. Note no. kept in ctx[name]
async function purchaseReturn(app: App, qty: string, name: string) {
  await purchaseMenu(app, 'Return', true);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.waitText('Select Party');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier_Reg', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.waitText('Bill Details');
  await app.select('#returnOfBill', 'Manual');
  await app.click('role=button:Ok', { insideModal: true });
  await app.sleep(2);
  await app.readValue('[formcontrolname="entryNo"]', name);
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_Nil', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', qty, { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', '100', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  await app.press('F10');
  await app.sleep(2.5);
  await app.press('F10', { unlessText: 'Bill Adjustment' });
  await app.sleep(2);
  // Bill Adjustment (bill-by-bill supplier): tick the test bill
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//div[@role="row"][.//div[contains(normalize-space(.),"{ctx.inv}")]]', { optional: true, insideModal: true });
  await app.press('Space', { ifText: 'Bill Adjustment' });
  await app.sleep(1);
  await app.press('F10', { ifText: 'Bill Adjustment' });
  await app.sleep(2);
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  // Return saved; a new return opens
  await app.waitText('Select Party');
  await app.press('Escape');
  await app.sleep(1.5);
}

async function deleteListRow(app: App, rowXpath: string) {
  await app.click(`xpath=(${rowXpath})[1]//div[@col-id="tmp_LedgerName"]`, { optional: true });
  await app.sleep(1);
  await app.click(`xpath=(${rowXpath})[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { optional: true });
  await app.sleep(2);
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(4);
}

test('Supplier outstanding after returns and payment → QA GST Billing General → purchase bill QA_Supplier_Reg 50 x QA_Item_Nil @100 = 5,000 → return 10 x 100 = 1,000 → return 15 x 100 = 1,500 (both adjusted to the bill) → payment 1,000 adjusted to the bill → Alt+O Payable → bill Outstanding 1,500', { tag: ['@TC_CPUR_134', '@p1', '@purchase'] }, async ({ app }) => {
  test.fixme(true, 'The case adjusts both returns by MODIFYING the purchase bill and pays 1,000 through its Mode of Payment (MBC-17508); no recording or spec shows where returns are adjusted inside a modified purchase bill. The steps below adjust each return in its own Bill Adjustment window and pay with a Payment voucher (TC_CACC_157 flow) - confirm the intended path before enabling.');
  app.meta({ id: 'TC_CPUR_134', createsData: true });
  await app.useCompany('QA GST Billing General');
  await home(app);
  // Purchase bill 5,000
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
  await app.fill('input[id^="txtentryNo"]', 'QA134-{now}');
  await app.readValue('input[id^="txtentryNo"]', 'inv');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_Nil', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 50
  await app.fill('#txt-quantity-0', '50', { insideModal: true });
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
  // Invoice Value 5,000.00 = 50 x 100 at 0% GST
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(translate(.,",",""),"5000.00")]');
  await app.press('F10');
  await app.sleep(2.5);
  await app.press('F10', { unlessText: 'Bill Adjustment' });
  await app.sleep(2);
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.waitText('Select Party');
  await app.press('Escape');
  await app.sleep(1.5);
  // Return 1 = 10 x 100 = 1,000; return 2 = 15 x 100 = 1,500
  await purchaseReturn(app, '10', 'r1');
  await purchaseReturn(app, '15', 'r2');
  // Payment 1,000 against the bill
  await home(app);
  await app.press('Control+F2');
  await app.waitText('Payment Voucher');
  await app.press('F2', { ifText: 'Payment Voucher List' });
  await app.sleep(2);
  // Mode: keep Cash Account
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Space in the ledger cell opens the ledger list' });
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Supplier_Reg', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+a');
  await app.press('1');
  await app.press('0');
  await app.press('0');
  await app.press('0');
  // Amount 1000
  await app.press('Enter');
  await app.sleep(1);
  // Short amount 0
  await app.press('Enter');
  await app.waitText('Bill Adjustment');
  await app.sleep(2);
  // Bill balance before the payment 3,500 = 5,000 - 1,000 - 1,500
  await app.assertVisible('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//div[@role="row"][.//div[contains(normalize-space(.),"{ctx.inv}")]][contains(normalize-space(.),"3,500")]');
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//div[@role="row"][.//div[contains(normalize-space(.),"{ctx.inv}")]]', { insideModal: true });
  await app.press('Space');
  await app.sleep(1);
  await app.press('F10');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.press('F10');
  await app.waitText('Saved Successfully');
  await app.click('role=button:Close', { optional: true, insideModal: true });
  await app.sleep(2);
  await home(app);
  // Alt+O > Payable > QA_Supplier_Reg > bill-wise
  await app.press('Alt+o');
  await app.clickText('Payable', { optional: true });
  await app.waitText('QA_Supplier_Reg');
  await app.sleep(3);
  await app.click('xpath=//div[@role="row"]//div[@col-id="LedgerName" and normalize-space(.)="QA_Supplier_Reg"]');
  await app.sleep(1);
  await app.press('Enter');
  await app.waitText('Due Date');
  await app.sleep(3);
  // Bill Amt 5,000
  await app.assertVisible('xpath=//div[@role="row"][contains(normalize-space(.),"{ctx.inv}")]//div[@col-id="BillAmt" and starts-with(translate(normalize-space(.),",",""),"5000")]');
  // Outstanding 1,500 = 5,000 - 1,000 - 1,500 - 1,000
  await app.assertVisible('xpath=//div[@role="row"][contains(normalize-space(.),"{ctx.inv}")]//div[@col-id="Outstanding" and starts-with(translate(normalize-space(.),",",""),"1500")]');
  await app.screenshot('TC_CPUR_134');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // The 1,000 payment voucher is left in place (no safe way to pick it out of the list); the returns and the bill
    // are deleted where the app allows it
    await purchaseMenu(app, 'Return', false);
    await deleteListRow(app, '//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Supplier_Reg"]][contains(.,"{ctx.r2}")]');
    await deleteListRow(app, '//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Supplier_Reg"]][contains(.,"{ctx.r1}")]');
    await purchaseMenu(app, 'Bill', false);
    await deleteListRow(app, '//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="{ctx.inv}"]]');
    await home(app);
  });
});
