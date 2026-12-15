// TC_COTH_178: Daily flow 7: payment to supplier against the purchase clears payable and lowers cash
// Source YAML: test-cases/trades/common_other_e2e.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p1
// Tags: trade:all, e2e, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: TC_COTH_172 bill 1120 unpaid
//   - Manual steps: Payment (Ctrl+F2) 1120 cash -> adjust the bill -> save
// Expected:
//   - Payable outstanding 0; supplier ledger balance 0; cash book -1120
// Destructive: yes
// spec-hash: 44c4b26c5941d91a
import { test, expect } from '../../lib/fixtures';

test('Daily flow 7: payment to supplier against the purchase clears payable and lower… → in QA GST Billing General → save → Payable outstanding 0; supplier ledger balance 0; cash book -1120', { tag: ['@TC_COTH_178', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_178', createsData: true });
  await app.useCompany('QA GST Billing General');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  await app.fill('input[placeholder="Search here.."]', 'Cash');
  await app.sleep(2.5);
  // Cash balance
  await app.readValue('xpath=//div[@col-id="0"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="Cash"]]/@row-index]]', 'cash0', { note: 'Cash balance' });
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  await app.fill('input[placeholder="Search here.."]', 'QA_Supplier_Reg');
  await app.sleep(2.5);
  // QA_Supplier_Reg balance
  await app.readValue('xpath=//div[@col-id="0"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="QA_Supplier_Reg"]]/@row-index]]', 'sup0', { note: 'QA_Supplier_Reg balance' });
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Purchase bill (Alt+P)
  await app.press('Alt+P');
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.clickText('Start Manual Entry', { insideModal: true });
  // Supplier invoice no. new every run
  await app.fill('xpath=//input[starts-with(@id,"txtentryNo")]', 'QA{now}', { insideModal: true });
  // Remember the invoice no.
  await app.readValue('xpath=//input[starts-with(@id,"txtentryNo")]', 'inv');
  await app.press('Enter');
  await app.press('Enter');
  await app.sleep(1);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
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
  await app.sleep(1.5);
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  await app.press('1');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Free 0
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+A');
  await app.press('1');
  await app.press('0');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Disc %: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Invoice value 1,120.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"1,120.00")]');
  await app.press('F10');
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(1.5);
  // Save
  await app.press('Enter');
  await app.waitText('Bill Adjustment', { optional: true, timeoutMs: 8000 });
  // Save the bill adjustment (New Ref)
  await app.press('F10', { ifText: 'Bill Adjustment' });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('F10', { unlessText: 'Select Party' });
  // Saved: a new purchase bill opens
  await app.waitText('Select Party');
  await app.press('Escape');
  await app.sleep(1.5);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Open Payment
  await app.press('Control+F2');
  await app.waitText('Payment Voucher');
  await app.sleep(2);
  // List opened: Create
  await app.press('F2', { ifText: 'Payment Voucher List' });
  await app.sleep(2);
  // Mode: keep Cash Account
  await app.press('Enter');
  await app.sleep(1.5);
  // Space in the ledger cell opens the ledger list
  await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Space in the ledger cell opens the ledger list' });
  // Account list opens
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Supplier_Reg', { insideModal: true });
  await app.sleep(2.5);
  // Pick QA_Supplier_Reg
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true, note: 'Pick QA_Supplier_Reg' });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.press('Control+a');
  await app.press('1');
  await app.press('1');
  await app.press('2');
  await app.press('0');
  // Amount 1120
  await app.press('Enter');
  await app.sleep(1);
  // Short amount 0
  await app.press('Enter');
  await app.waitText('Bill Adjustment');
  await app.sleep(2);
  // Bill {ctx.inv} balance 1,120.00
  await app.assertVisible('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//div[@role="row"][.//div[contains(normalize-space(.),"{ctx.inv}")]][contains(normalize-space(.),"1,120.00")]', { note: 'Bill {ctx.inv} balance 1,120.00' });
  // Bill {ctx.inv}
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//div[@role="row"][.//div[contains(normalize-space(.),"{ctx.inv}")]]', { insideModal: true });
  // Tick the bill
  await app.press('Space');
  await app.sleep(1.5);
  // Adjusted 1,120.00
  await app.assertVisible('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//*[contains(normalize-space(.),"1,120.00")]');
  // Save the bill adjustment
  await app.press('F10');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Save the payment
  await app.press('F10');
  // 'Payment Voucher Saved Successfully'
  await app.waitText('Saved Successfully');
  // Close the print popup
  await app.click('role=button:Close', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  await app.fill('input[placeholder="Search here.."]', 'QA_Supplier_Reg');
  await app.sleep(2.5);
  // QA_Supplier_Reg balance
  await app.readValue('xpath=//div[@col-id="0"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="QA_Supplier_Reg"]]/@row-index]]', 'sup1', { note: 'QA_Supplier_Reg balance' });
  // Supplier back to its balance before the bill (payable cleared)
  await app.assertSame('{ctx.sup0}', '{ctx.sup1}', { note: 'Supplier back to its balance before the bill (payable cleared)' });
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  await app.fill('input[placeholder="Search here.."]', 'Cash');
  await app.sleep(2.5);
  // Cash balance
  await app.readValue('xpath=//div[@col-id="0"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="Cash"]]/@row-index]]', 'cash1', { note: 'Cash balance' });
  // Cash down by 1,120.00
  await app.assertSame('{ctx.cash0} - 1120', '{ctx.cash1}');
  await app.screenshot('TC_COTH_178');
  await app.cleanup(async () => {
    await app.press('Escape');
  });
  await app.sleep(1.5);
  await app.cleanup(async () => {
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(1.5);
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
  });
  await app.sleep(1);
  await app.cleanup(async () => {
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(2);
});
