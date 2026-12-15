// TC_COTH_188: Daily flow 17: sale return of 1 adds stock back and reduces the customer balance
// Source YAML: test-cases/trades/common_other_e2e.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, e2e, passed
// Preconditions:
//   - Data: TC_COTH_174 bill
//   - Manual steps: sale return 1 qty against the bill -> save
//   - Data: the steps make their own bill (4 x QA_Item_GST12) and return 1 of it
// Expected:
//   - Stock +1; customer ledger Cr 168 (150 + 12%); GSTR-1 shows a credit note for it
// Destructive: yes
// spec-hash: 51f4551010958b63
import { test, expect } from '../../lib/fixtures';

test('Daily flow 17: sale return of 1 adds stock back and reduces the customer balance → in QA GST Pharma Distribution → save → Stock +1; customer ledger Cr 168 (150 + 12%); GSTR-1 shows a credit n…', { tag: ['@TC_COTH_188', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_188', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Pharma Distribution');
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Party list opens
  await app.waitText('Select Party');
  // Pick QA_Party_Registered
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Registered"]', { insideModal: true, note: 'Pick QA_Party_Registered' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Registered');
  // Wait for the cursor to reach the first product cell
  await app.sleep(4);
  // Type QA_Item_GST12 (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_GST12 (opens the item list)' });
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
  await app.sleep(1.5);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take the item
  await app.press('Enter');
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QAB1"]');
  // Take batch QAB1
  await app.press('Enter', { note: 'Take batch QAB1' });
  // Cursor on quantity
  await app.assertVisible('#txt-quantity-0');
  // Let the last-deal panel settle
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('4', { target: '#txt-quantity-0' });
  // Qty 4 typed
  await app.assertValue('#txt-quantity-0', '4');
  await app.press('Enter', { target: '#txt-quantity-0' });
  // Free 0
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1);
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  // Sale Rate
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  // Sale Rate: 100 typed
  await app.assertValue('#txt-salePurchaseRate-0', '100');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  // Disc
  await app.press('Enter');
  await app.sleep(1.5);
  // Tax Info: CGST 24.00
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="24.00"]');
  // Bill to the registered customer: 4 x 100 = 400 + 12% = 448.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 448.00"]');
  // Bill number
  await app.readValue('[formcontrolname="entryNo"]', 'billno');
  // Save
  await app.press('F10');
  // Saved: print window
  await app.waitText('Select Format');
  await app.press('Escape');
  // A new bill opens
  await app.waitText('Select Party');
  // Close the party list of the new bill
  await app.press('Escape');
  await app.sleep(1.5);
  // Esc Close the empty bill that opened after the save
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving? -> Yes (when asked)
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.fill('input[placeholder="Search here.."]', 'QA_Item_GST12');
  await app.sleep(3);
  // Stock after the bill
  await app.readValue('xpath=//div[@col-id="Opening"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Item_GST12"]]/@row-index]]', 'stock1', { note: 'Stock after the bill' });
  await app.press('Alt+H');
  await app.sleep(3);
  // Side menu Purchase (resets the open group)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Purchase")]');
  await app.sleep(1);
  // Side menu Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Sale")]');
  await app.sleep(1);
  // Sale > Return + (new return)
  await app.click('xpath=//a[@title="Return" and starts-with(@id,"menu-")]/following-sibling::a[contains(@class,"addLInks")][1]');
  await app.waitText('Sale Return Credit Note');
  await app.sleep(3);
  // Date
  await app.press('Enter');
  // Bill Details opens (party still Cash Account)
  await app.waitText('Returns of Bills');
  // Close it to pick the party first
  await app.click('xpath=//ngb-modal-window//button[contains(@class,"close")]', { insideModal: true, note: 'Close it to pick the party first' });
  await app.sleep(1.5);
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  await app.sleep(0.8);
  // Party list
  await app.press('Space');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // QA_Party_Registered balance before the return
  await app.readValue('xpath=//ngb-modal-window//div[@col-id="0"][ancestor::div[@row-index=//ngb-modal-window//div[contains(@class,"ag-row")][.//div[@col-id][normalize-space()="QA_Party_Registered"]]/@row-index]]', 'bal0', { note: 'QA_Party_Registered balance before the return' });
  // Pick QA_Party_Registered
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Registered"]', { insideModal: true, note: 'Pick QA_Party_Registered' });
  await app.press('Enter');
  // Bill Details
  await app.waitText('Returns of Bills');
  await app.sleep(1);
  // Returns of Bills = Single
  await app.assertValue('#returnOfBill', 'Single');
  await app.press('Control+a', { target: '#txtbillNo' });
  // Bill No. of the bill just saved
  await app.fill('#txtbillNo', '{ctx.billno}', { insideModal: true });
  await app.assertValue('#txtbillNo', '{ctx.billno}');
  await app.press('Enter', { target: '#txtbillNo' });
  await app.sleep(2.5);
  // Bill found: amount 448.00
  await app.assertValue('#txttotaliteminvoice', '448.00');
  // Ok
  await app.press('Enter');
  await app.waitText('Loading Bills');
  await app.sleep(1.5);
  await app.assertText('Bill No. : {ctx.billno}');
  // Load the bill's items
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(3);
  // Qty cell of the loaded line
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  await app.sleep(1);
  await app.assertVisible('#txt-quantity-0:focus');
  // Return qty
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('1', { target: '#txt-quantity-0' });
  // Return qty: 1 typed
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Free
  await app.press('Enter');
  await app.sleep(1);
  // Rate
  await app.press('Enter');
  await app.sleep(1);
  // Disc
  await app.press('Enter');
  await app.sleep(1.5);
  // 1 x 100 = 100.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"100.00")]');
  // Tax Info: CGST 6.00
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="6.00"]');
  // Credit note 100 + 12% = 112.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 112.00"]');
  // Cr. Note number
  await app.readValue('[formcontrolname="entryNo"]', 'crno');
  // Save
  await app.press('F10');
  // Saved: print window
  await app.waitText('Select Format');
  await app.press('Escape');
  // Next return opens with the party list
  await app.waitText('Select Party', { note: 'Next return opens with the party list' });
  await app.sleep(2);
  // Customer balance lower by the credit note 112.00
  await app.assertValue('xpath=//ngb-modal-window//div[@col-id="0"][ancestor::div[@row-index=//ngb-modal-window//div[contains(@class,"ag-row")][.//div[@col-id][normalize-space()="QA_Party_Registered"]]/@row-index]]', '{ctx.bal0-112}', { note: 'Customer balance lower by the credit note 112.00' });
  await app.screenshot('TC_COTH_188_balance');
  // Close the party list
  await app.press('Escape');
  // Esc Close the empty bill that opened after the save
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving? -> Yes (when asked)
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.fill('input[placeholder="Search here.."]', 'QA_Item_GST12');
  await app.sleep(3);
  // Stock +1 after the return
  await app.assertValue('xpath=//div[@col-id="Opening"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Item_GST12"]]/@row-index]]', '{ctx.stock1+1}', { note: 'Stock +1 after the return' });
  await app.press('Alt+H');
  await app.sleep(2);
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open GSTR-1
  await app.clickText('GSTR-1', { exact: true });
  await app.waitText('B2B Invoices');
  // Period (Alt+D)
  await app.press('Alt+D');
  await app.waitText('Date Filter');
  await app.fill('input#fromDateFilter', '{today}', { insideModal: true });
  await app.fill('input#toDateFilter', '{today}', { insideModal: true });
  // Period = today
  await app.click('#btn-Ok', { insideModal: true });
  await app.sleep(3);
  await app.sleep(0.1);
  // Select the Notes(Registered) row
  await app.click('xpath=//div[contains(@class,"ag-row")]//div[@col-id="Particulars"][contains(.,"Notes(Registered)")]', { note: 'Select the Notes(Registered) row' });
  // Enter: bill-wise details of Notes(Registered)
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Note/Refund Voucher Number');
  // GSTR-1 CDNR lists this credit note for the customer
  await app.assertVisible('xpath=//div[@col-id="NoteRefundVoucherNumber"][normalize-space()="{ctx.crno}"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="ReceiverName"][normalize-space()="QA_Party_Registered"]]/@row-index]]');
  await app.screenshot('TC_COTH_188');
  await app.press('Alt+H');
  await app.sleep(2);
});
