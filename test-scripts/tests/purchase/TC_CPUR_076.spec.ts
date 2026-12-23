// TC_CPUR_076: Purchase bill adjusted against a payment cannot be deleted
// Source YAML: test-cases/trades/common_purchase_stock.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: purchase   Priority: p1   Category: CORE
// Preconditions:
//   - Data: purchase bill fully adjusted in a payment voucher -> the test buys 7 x QA_Item_GST12 at 100 from QA_Supplier_Reg (bill-by-bill, QA GST Billing General): 700 + 12% = 784.00, and pays 784 adjusted to it
//   - Manual steps: Purchase > Bill list -> Delete the bill
//   - Open question (case): usp_ValidateSalePurchaseDelete via Common/CheckDeleteValidation does the check, but no user message text was found - the test checks the bill stays listed
//   - KB: codekb md sales-purchase/17 part-11 (ValidateDeleteSalePurchase must pass, e.g. no adjustment), usp_ValidateSalePurchaseDelete; Common/CheckDeleteValidation (CommonController.cs:435-457)
// Expected:
//   - Delete is refused while the adjustment exists; removing the adjustment first allows the delete
// Sources: specs copied: accounting/TC_CACC_157 (purchase entry, Payment voucher Ctrl+F2 with Bill Adjustment tick), purchase/TC_CPUR_075 (list delete + confirmation text); backend/knowledge/accounts.yaml (voucher delete: soft, outstanding reversed)
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as pur from '../../lib/purchaseSteps';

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

async function closeAll(app: App) {
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Escape', { optional: true });
  await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await home(app);
}

// New purchase bill header: supplier, Invoice No., today's date (TC_CPUR_075 / TC_GARM_038)
async function purchaseHeader(app: App, supplier: string, inv: string) {
  await home(app);
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', supplier, { insideModal: true });
  await app.sleep(2.5);
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${supplier}"]`, { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.assertValue('[formcontrolname="ledgerName"]', supplier);
  await app.fill('input[id^="txtentryNo"]', inv);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
}

// Save the purchase bill: F10 through Bill Value, Bill Adjustment / Proceed when they come (TC_CPUR_075, TC_GARM_045)
// live 19-Dec-2026 (run 1, fail_step_53): two F10 presses left the focus on Bill Value (784.00) and the bill unsaved;
// the shared pur.savePurchaseBill (live-proven in TC_CPUR_041/075/078) clicks Save until the next bill's Select Party.
async function savePurchase(app: App) {
  await pur.savePurchaseBill(app);
  await app.waitText('Select Party');
  await app.press('Escape');
  await app.sleep(1.5);
}

async function purchaseList(app: App) {
  await home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Bill"]');
  await app.waitText('Purchase Bill List');
  await app.sleep(3);
}

const purchaseRow = (inv: string) => `(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="${inv}"]])[1]`;

async function deletePurchase(app: App, inv: string) {
  await purchaseList(app);
  await app.click(`xpath=${purchaseRow(inv)}//div[@col-id="tmp_LedgerName"]`, { optional: true });
  await app.sleep(1);
  await app.click(`xpath=${purchaseRow(inv)}//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { optional: true });
  await app.sleep(2);
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.clickText('Yes', { optional: true, insideModal: true });
  await app.sleep(4);
}

async function askDelete(app: App, inv: string) {
  await purchaseList(app);
  await app.click(`xpath=${purchaseRow(inv)}//div[@col-id="tmp_LedgerName"]`);
  await app.sleep(1);
  await app.click(`xpath=${purchaseRow(inv)}//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`);
  await app.sleep(2);
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
  await app.sleep(2);
  await app.clickText('Yes', { optional: true, insideModal: true });
  await app.sleep(4);
}

async function paymentList(app: App) {
  // live 19-Dec-2026 (run 2, fail_step_168): Ctrl+F2 opens a NEW Payment Voucher, not the list, and Esc did not leave it.
  // Side-menu route of tests/accounting/TC_CACC_162 (live-proven): Purchase (folds the others) > Accounting Trans. > Payment.
  await home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]', { note: 'Side menu: Purchase (folds other groups)' });
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]', { note: 'Side menu: Accounting Trans.' });
  await app.sleep(2);
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Payment"]', { note: 'Accounting Trans. > Payment' });
  await app.waitText('Payment Voucher List');
  await app.sleep(3);
}

const payRow = '(//div[@role="row"][contains(.,"QA_Supplier_Reg")][contains(.,"784.00")])[1]';

test('Adjusted purchase bill cannot be deleted → QA GST Billing General → purchase QA_Supplier_Reg 7 x QA_Item_GST12 @100 = 784.00 → payment 784 adjusted to the bill → Purchase Bill list → Delete → refused, bill still listed → delete the payment → Delete the bill → deleted', { tag: ['@TC_CPUR_076', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_076', createsData: true });
  await app.useCompany('QA GST Billing General');
  await purchaseHeader(app, 'QA_Supplier_Reg', 'QA076-{now}');
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', '7', { insideModal: true });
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
  // 7 x 100 = 700 + 12% GST = 784.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"784.00")]');
  await savePurchase(app);
  // Payment 784 adjusted to the bill
  await home(app);
  await app.press('Control+F2');
  await app.waitText('Payment Voucher');
  await app.press('F2', { ifText: 'Payment Voucher List' });
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Space', { optional: true, unlessText: 'Ledger Master' });
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Supplier_Reg', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+a');
  for (const k of ['7', '8', '4']) await app.press(k);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.waitText('Bill Adjustment');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//div[@role="row"][.//div[contains(normalize-space(.),"QA076-{now}")]]', { insideModal: true });
  await app.press('Space');
  await app.sleep(1);
  await app.press('F10');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.press('F10');
  await app.waitText('Saved Successfully');
  await app.click('role=button:Close', { optional: true, insideModal: true });
  await app.sleep(2);
  // Delete the adjusted bill: refused
  await askDelete(app, 'QA076-{now}');
  await app.screenshot('TC_CPUR_076_refused');
  await app.press('Escape', { optional: true });
  await purchaseList(app);
  await app.assertVisible(`xpath=${purchaseRow('QA076-{now}')}`);
  // Remove the adjustment: delete the payment voucher
  // live 19-Dec-2026 (run 3): an earlier failed run had left its own QA_Supplier_Reg 784.00 payment; the first matching
  // row was that old one, so this run's bill stayed adjusted and its delete was refused again. Every QA_Supplier_Reg
  // 784.00 payment is a voucher made by this script (784 = 7 x 100 + 12%), so all of them are deleted (each logged),
  // which removes this run's adjustment whatever the row order.
  await paymentList(app);
  for (let k = 0; k < 6 && (await app.page.locator(`xpath=${payRow}`).count()) > 0; k++) {
    await app.note(`Delete test payment ${k + 1}: ${((await app.page.locator(`xpath=${payRow}`).innerText().catch(() => '')) || '').replace(/\s+/g, ' ').slice(0, 120)}`);
    await app.click(`xpath=${payRow}//div[@col-id="tmp_LedgerName" or @col-id="LedgerName"]`, { optional: true });
    await app.click(`xpath=${payRow}//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`);
    await app.sleep(2);
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { insideModal: true });
    await app.sleep(2);
    await app.clickText('Yes', { insideModal: true });
    await app.sleep(4);
  }
  // Now the bill can be deleted
  await askDelete(app, 'QA076-{now}');
  await purchaseList(app);
  await app.assertNotVisible('xpath=//div[@role="row"]//div[@col-id="partyBillNo" and normalize-space(.)="QA076-{now}"]');
  await app.screenshot('TC_CPUR_076');
  await app.cleanup(async () => {
    await closeAll(app);
    await deletePurchase(app, 'QA076-{now}');
    await home(app);
  });
});
