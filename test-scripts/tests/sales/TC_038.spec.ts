// TC_038: Modify Sale Bill By Replacing Item → Open And Create Bill → Open Saved Bill → Replace Existing Item → Save
// Source YAML: test-cases/saved/TC_038.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: studio, anuj-raghav, from:modification.spec.ts, priority-medium
// Preconditions:
//   - Created by anuj.r@margbooks.net | 2026-12-07 12:42
//   - Source: ANUJ RAGHAV's modification.spec.ts (Playwright), converted to Studio steps
//   - Note: Settings: Calculation Type in Sale = Exclusive (set by the test, put back after it)
//   - Note: Patient & Doctor Name Must = Yes in QA GST Chemist: the bill gets Sample Patient so it can be saved
//   - Note: Data: QA_Item_GST12 (MRP 120, 12%) qty 2; QA_Item_GST5 (MRP 60, 5%) qty 1; party QA_Party_Debtor
// Expected:
//   - Saved bill now has QA_Item_GST5: Invoice Value 63.00
// Destructive: yes
// spec-hash: ef054163e7f5e42d
import { test, expect } from '../../lib/fixtures';

test('Modify Sale Bill By Replacing Item → Open And Create Bill → Open Saved Bill → Replace Existing Item → Save', { tag: ['@TC_038', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_038', createsData: true });
  // Open the QA test company QA GST Chemist
  await app.useCompany('QA GST Chemist', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  // The bill is saved without an M.R. name (QA baseline of QA GST Chemist: No; put back after the test)
  await app.ensureSetting('M.R Required In Sale? = No');
  // Modifying a saved sale bill must be allowed (QA GST Chemist baseline: No = view only, no Edit button)
  await app.ensureSetting('Allow Modifications and Deletion in Sale = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Control Room: Calculation Type in Sale #1 = Exclusive for this test (put back after it)
  await app.ensureSetting('Calculation Type in Sale #1 = Exclusive');
  // Alt+N: new Sale Bill
  await app.press('Alt+n');
  // The party list opens (Ask Party in Retail Billing = Ask)
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(3);
  // Header: party filled
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  await app.sleep(1.5);
  // Close the item list if it opened by itself
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Item"]]//*[normalize-space()="×"]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Patient Name
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.sleep(2);
  await app.clickText('Sample Patient', { insideModal: true });
  await app.sleep(2);
  // Doctor fills in by itself
  await app.assertValue('[formcontrolname="DoctorName"]', 'Sample Doctor');
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Space');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(3);
  // Header: party filled
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Product cell, row 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  // Item found
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12")]');
  // Take QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems' });
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1);
  // Take the batch
  await app.press('Enter', { note: 'Take the batch' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  // Qty 2
  await app.fill('#txt-unitToEnteredValue-0', '2');
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(1.2);
  // Keep the rate
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.2);
  await app.sleep(2);
  // Invoice Value 268.80 (2 x 120 + 12%)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(translate(normalize-space(.),",",""),"268.80")]');
  // Bill No. (ANUJ RAGHAV: entryNo)
  await app.readValue('input[formcontrolname="entryNo"]', 'bno');
  // F10 Save
  // F10 until the Mode Of Payment window (Bill Details / Patient / Bill Discount may come first)
  await app.pressUntil('F10', 'This is the total amount you need to collect');
  // SAVE (unpaid: party balance)
  await app.clickText('SAVE', { insideModal: true, note: 'SAVE (unpaid: party balance)' });
  // Print window = bill saved
  // App 4.3.617.b shows no Print window after this save (the saved bill stays open); ANUJ RAGHAV's test only closes it when it comes
  await app.waitText('Select Format', { optional: true, timeoutMs: 10000 });
  // Close the print window
  await app.press('Escape');
  await app.sleep(4);
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Esc Close
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  await app.sleep(1.5);
  // Close without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Invoice List
  await app.press('Alt+m');
  await app.waitText('Invoice List');
  await app.sleep(3);
  // The saved bill's row
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//div[@col-id][normalize-space()="QA_Party_Debtor"]');
  // Edit (pencil)
  await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bno}"]]//button[starts-with(@id,"Grideditbtn")]');
  // the bill loads
  await expect(app.page.locator('input[formcontrolname="entryNo"]')).toHaveValue(/.+/, { timeout: 30_000 });
  // The saved bill is open for modification
  await app.assertValue('input[formcontrolname="entryNo"]', '{ctx.bno}');
  // Product cell of row 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  // Search QA_Item_GST5
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(2);
  // Take QA_Item_GST5 in place of QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems' });
  // Replace item? Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  // Qty 1
  await app.fill('#txt-unitToEnteredValue-0', '1');
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(1.2);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(2);
  // Row 1 is now QA_Item_GST5
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(translate(normalize-space(.),",",""),"QA_Item_GST5")]');
  // QA_Item_GST12 is gone from the bill
  await app.assertNotVisible('xpath=//div[@row-index][.//div[@col-id="itemLinkID"][normalize-space()="QA_Item_GST12"]]');
  // CGST 1.50
  await app.assertVisible('xpath=//*[normalize-space()="CGST"]/following::*[contains(translate(normalize-space(.),",",""),"1.50")][1]');
  // SGST 1.50
  await app.assertVisible('xpath=//*[normalize-space()="SGST"]/following::*[contains(translate(normalize-space(.),",",""),"1.50")][1]');
  // Invoice Value 63.00 (1 x 60 + 5%)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(translate(normalize-space(.),",",""),"63.00")]');
  // F10 Save
  // F10 until the Mode Of Payment window (Bill Details / Patient / Bill Discount may come first)
  await app.pressUntil('F10', 'This is the total amount you need to collect');
  // SAVE (unpaid: party balance)
  await app.clickText('SAVE', { insideModal: true, note: 'SAVE (unpaid: party balance)' });
  // Print window = bill saved
  // App 4.3.617.b shows no Print window after this save (the saved bill stays open); ANUJ RAGHAV's test only closes it when it comes
  await app.waitText('Select Format', { optional: true, timeoutMs: 10000 });
  // Close the print window
  await app.press('Escape');
  await app.sleep(4);
  await app.screenshot('ANUJ_MOD_1');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.sleep(1.5);
    // Close without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
