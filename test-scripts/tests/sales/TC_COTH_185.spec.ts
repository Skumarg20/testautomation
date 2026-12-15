// TC_COTH_185: Daily flow 14: modifying sale quantity 4 to 3 updates stock, ledger, outstanding and GSTR-1 once
// Source YAML: test-cases/trades/common_other_e2e.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, e2e, edit, passed
// Preconditions:
//   - Data: unpaid test sale bill 4 qty @150 + 12%
//   - Manual steps: modify qty to 3 -> save
//   - Settings: Calculation Type in Sale = Exclusive (asserted; it was found Inclusive on 20-11 and set back to Exclusive)
//   - Data made by the steps: QA_Party_Debtor bill QA_Item_GST12 qty 4 @ 120 (MRP; a rate of 150 is refused in Chemist: 'All Sale Rates Should Not Be More Than From M.R.P.')
// Expected:
//   - Unpaid bill 4 x 120 + 12% (538.00) modified to qty 3: bill 403.20 -> 403.00; stock +1 against the original bill (net -3); party ledger/outstanding + 403.00; GSTR-1 B2C(Small) taxable + 360.00 and one voucher for the bill (no duplicate)
// Destructive: yes
// spec-hash: ed0e2ab265bf9a28
import { test, expect } from '../../lib/fixtures';

test('Daily flow 14: modifying sale quantity 4 to 3 updates stock, ledger, outstandin… → in QA GST Chemist → save → Unpaid bill 4 x 120 + 12% (538.00) modified to qty 3: bill 403.20 ->…', { tag: ['@TC_COTH_185', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_185', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA GST Chemist', { preconds: ['Calculation Type in Sale = Exclusive', 'Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Calculation Type in Sale = Exclusive
  await app.ensureSetting('Calculation Type in Sale = Exclusive', { optionalEnv: true });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  // The bill is saved without an M.R. name (QA baseline of QA GST Chemist: No; put back after the test)
  await app.ensureSetting('M.R Required In Sale? = No');
  await app.press('Alt+h');
  await app.sleep(3);
  // Precondition: exclusive tax
  await app.assertSetting('Calculation Type in Sale #1 = Exclusive');
  await app.press('Alt+h');
  await app.sleep(3);
  // Item list (a screen with the side menu)
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  await app.clickText('Statutory Report');
  // Statutory Report > GSTR-1 (opens on the previous month)
  await app.clickText('GSTR-1');
  await app.waitText('B2C(Small)');
  await app.sleep(2);
  // Alt+D: date filter (offers the current month)
  await app.press('Alt+d');
  await app.waitText('Date Filter');
  await app.clickText('Ok', { insideModal: true });
  await app.sleep(4);
  // GSTR-1 B2C(Small) taxable before
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"B2C(Small)")]]//div[@col-id="TaxableValue"]', 'tx0');
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"B2C(Small)")]]//div[@col-id="Vouchers"]', 'v0');
  await app.press('Alt+h');
  await app.sleep(3);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.fill('input[placeholder="Search here.."]', 'QA_Party_Debtor');
  await app.sleep(3);
  // Party balance before
  await app.readValue('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_Debtor"]]//div[@col-id="0"]', 'b0', { note: 'Party balance before' });
  await app.press('Alt+h');
  await app.sleep(3);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(3);
  // Stock before
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]]//div[@col-id="multiunitdetails"]', 's0', { note: 'Stock before' });
  await app.press('Alt+h');
  await app.sleep(3);
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // New bill opens with the party list (Ask Party in Retail Billing = Ask)
  await app.waitText('Select Party', { note: 'New bill opens with the party list (Ask Party in Retail Billing = Ask)' });
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Cursor moves to the first Product cell
  await app.sleep(3);
  // Patient Name
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.sleep(2);
  await app.clickText('Sample Patient', { insideModal: true });
  await app.sleep(2);
  // The patient's doctor fills in by itself
  await app.assertValue('[formcontrolname="DoctorName"]', 'Sample Doctor');
  // The patient switched the party to its own ledger: pick the party again
  await app.click('[formcontrolname="ledgerName"]', { note: 'The patient switched the party to its own ledger: pick the party again' });
  await app.press('Space');
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Cursor goes to the first Product cell and the item list opens
  await app.waitText('Select Item');
  // Type QA_Item_GST12 (the item list opens and filters)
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
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take QA_Item_GST12
  await app.press('Enter');
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1);
  // Take the batch
  await app.press('Enter', { note: 'Take the batch' });
  // Cursor on quantity
  await app.assertVisible('#txt-unitToEnteredValue-0');
  await app.sleep(1);
  // Qty 4
  await app.press('4');
  await app.press('Enter');
  // Cursor on the rate
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Rate 120
  await app.press('1');
  await app.press('2');
  await app.press('0');
  // Rate entered
  await app.press('Enter');
  // Cursor on the next empty line
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(2);
  // Unpaid bill 4 x 120 = 480 + 12% = 537.60
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")][contains(normalize-space(.),"537.60")] | //div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(normalize-space(.),"537.60")]');
  await app.readValue('input[formcontrolname="entryNo"]', 'bno');
  // Save
  // F10 until the Mode Of Payment window (Bill Details / Patient / Bill Discount may come first)
  await app.pressUntil('F10', 'This is the total amount you need to collect');
  // SAVE in Mode Of Payment (unpaid: stays as party balance)
  await app.clickText('SAVE', { insideModal: true, note: 'SAVE in Mode Of Payment (unpaid: stays as party balance)' });
  // Print window = bill saved
  await app.waitText('Select Format');
  // Close the print window
  await app.press('Escape');
  await app.sleep(4);
  // Close the party list of the next bill
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Esc Close the empty bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+m');
  await app.waitText('Invoice List');
  await app.sleep(3);
  // Saved 538.00 (rounded)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//div[@col-id][contains(.,"538.00")]');
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//div[@col-id][normalize-space()="QA_Party_Debtor"]');
  // Edit (pencil)
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//button[starts-with(@id,"Grideditbtn")]');
  await app.sleep(5);
  // The bill opens for modification
  await app.assertValue('input[formcontrolname="entryNo"]', '{ctx.bno}');
  // Qty cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="unitToEnteredValue"]');
  await app.sleep(1);
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  await app.press('Control+a');
  // Qty 4 -> 3
  await app.press('3');
  await app.press('Enter');
  await app.sleep(2);
  // 3 x 120 = 360 + 12% = 403.20
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")][contains(normalize-space(.),"403.20")] | //div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(normalize-space(.),"403.20")]');
  // Save
  // F10 until the Mode Of Payment window (Bill Details / Patient / Bill Discount may come first)
  await app.pressUntil('F10', 'This is the total amount you need to collect');
  // SAVE in Mode Of Payment (unpaid: stays as party balance)
  await app.clickText('SAVE', { insideModal: true, note: 'SAVE in Mode Of Payment (unpaid: stays as party balance)' });
  // Print window = bill saved
  await app.waitText('Select Format');
  // Close the print window
  await app.press('Escape');
  await app.sleep(4);
  // List: 403.00 (rounded), one row for the bill
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//div[@col-id][contains(.,"403.00")]');
  await app.press('Alt+h');
  await app.sleep(3);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.fill('input[placeholder="Search here.."]', 'QA_Party_Debtor');
  await app.sleep(3);
  // Ledger / outstanding: before + 403.00 (not 538)
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_Debtor"]]//div[@col-id="0"][contains(normalize-space(.),"{ctx.b0+403}")]');
  await app.press('Alt+h');
  await app.sleep(3);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(3);
  // Stock: before - 3 (the 4th unit came back)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]]//div[@col-id="multiunitdetails"][number(translate(normalize-space(.),",","")) = number(translate("{ctx.s0}",",","")) - 3]', { note: 'Stock: before - 3 (the 4th unit came back)' });
  await app.press('Alt+h');
  await app.sleep(3);
  // Item list (a screen with the side menu)
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  await app.clickText('Statutory Report');
  // Statutory Report > GSTR-1 (opens on the previous month)
  await app.clickText('GSTR-1');
  await app.waitText('B2C(Small)');
  await app.sleep(2);
  // Alt+D: date filter (offers the current month)
  await app.press('Alt+d');
  await app.waitText('Date Filter');
  await app.clickText('Ok', { insideModal: true });
  await app.sleep(4);
  // GSTR-1 B2C(Small) taxable = before + 360.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"B2C(Small)")]]//div[@col-id="TaxableValue"][normalize-space()="{ctx.tx0+360}"]');
  // One voucher more, no duplicate
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Particulars"][contains(.,"B2C(Small)")]]//div[@col-id="Vouchers"][normalize-space()="{ctx.v0+1}"]');
  await app.screenshot('TC_COTH_185');
  await app.press('Alt+h');
  await app.sleep(2);
});
