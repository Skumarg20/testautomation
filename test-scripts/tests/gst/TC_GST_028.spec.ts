// TC_GST_028: Period boundaries: 01-09-2026 and 30-09-2026 inclusive, bill on 30-09 included, 01-10 excluded
// Source YAML: test-cases/library/gst.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p2
// Tags: imported, boundary, trade:all, app_defect
// Preconditions:
//   - Source: ai-projects e2e/scenarios/gst-report.md GR-12 (PRD 02)
//   - Settings: Sale BackDate Billing = Yes during the steps (put back to No)
// Expected:
//   - Bills dated 30-09 are in the Sep period and bills dated 01-10 are not; each period (summary and bill-wise drill) shows only its own bills
// Known issue: yes
// Destructive: yes
// spec-hash: dd34ab3bb68d0578
import { test, expect } from '../../lib/fixtures';

test('Period boundaries: 01-09-2026 and 30-09-2026 inclusive, bill on 30-09 included… → in QA GST Grocery → Bills dated 30-09 are in the Sep period and bills dated 01-10 are not…', { tag: ['@TC_GST_028', '@p2', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_GST_028', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Grocery', { preconds: ['Sale BackDate Billing = Yes during the steps'] });
  // Precondition: Sale BackDate Billing = Yes during the steps
  await app.ensureSetting('Sale BackDate Billing = Yes during the steps', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Sale BackDate Billing = Yes to date bills in Sep/Oct (No in this company; put back)
  await app.setSetting('Sale BackDate Billing = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  await app.sleep(3);
  // With back-date billing the bill starts on the Date field
  await app.assertVisible('xpath=//input[contains(@class,"mydate")][@id][1]');
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.press('Control+a', { target: 'xpath=//input[contains(@class,"mydate")]' });
  // Date 30-09-2026
  await app.fill('xpath=//input[contains(@class,"mydate")]', '30-09-2026');
  await app.press('Enter', { target: 'xpath=//input[contains(@class,"mydate")]' });
  await app.waitText('Select Party');
  // Pick QA_Party_Registered
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Registered"]', { insideModal: true, note: 'Pick QA_Party_Registered' });
  await app.press('Enter');
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Registered');
  // Bill date 30-09-2026
  await app.assertValue('xpath=//input[contains(@class,"mydate")]', '30-09-2026');
  // First product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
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
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  await app.sleep(2);
  // Take the M.R.P lot
  await app.press('Enter');
  await app.sleep(2);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 2
  await app.press('2');
  await app.press('Enter');
  await app.sleep(1);
  // Rate: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Bill number of the 30-09-2026 bill
  await app.readValue('[formcontrolname="entryNo"]', 'b30');
  // Save (F10)
  await app.press('F10');
  await app.sleep(2);
  // F10
  await app.press('F10');
  await app.sleep(2);
  // F10: Mode Of Payment
  await app.press('F10');
  await app.sleep(2);
  // Mode Of Payment window
  await app.assertVisible('#BalanceAdjusted');
  await app.sleep(1);
  // SAVE (credit bill)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  await app.sleep(3);
  // Bill Adjustment: Save (when shown)
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Proceed (when asked)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  // Saved: Print window
  await app.waitText('Select Format');
  await app.press('Escape');
  // A new bill opens
  await app.waitText('Select Party');
  await app.press('Escape');
  await app.sleep(1.5);
  // Esc Close the empty bill that opened after the save
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving? -> Yes (when asked)
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  await app.sleep(3);
  // With back-date billing the bill starts on the Date field
  await app.assertVisible('xpath=//input[contains(@class,"mydate")][@id][1]');
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.press('Control+a', { target: 'xpath=//input[contains(@class,"mydate")]' });
  // Date 01-10-2026
  await app.fill('xpath=//input[contains(@class,"mydate")]', '01-10-2026');
  await app.press('Enter', { target: 'xpath=//input[contains(@class,"mydate")]' });
  await app.waitText('Select Party');
  // Pick QA_Party_Registered
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Registered"]', { insideModal: true, note: 'Pick QA_Party_Registered' });
  await app.press('Enter');
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Registered');
  // Bill date 01-10-2026
  await app.assertValue('xpath=//input[contains(@class,"mydate")]', '01-10-2026');
  // First product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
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
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  await app.sleep(2);
  // Take the M.R.P lot
  await app.press('Enter');
  await app.sleep(2);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 3
  await app.press('3');
  await app.press('Enter');
  await app.sleep(1);
  // Rate: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Bill number of the 01-10-2026 bill
  await app.readValue('[formcontrolname="entryNo"]', 'b01');
  // Save (F10)
  await app.press('F10');
  await app.sleep(2);
  // F10
  await app.press('F10');
  await app.sleep(2);
  // F10: Mode Of Payment
  await app.press('F10');
  await app.sleep(2);
  // Mode Of Payment window
  await app.assertVisible('#BalanceAdjusted');
  await app.sleep(1);
  // SAVE (credit bill)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  await app.sleep(3);
  // Bill Adjustment: Save (when shown)
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Proceed (when asked)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  // Saved: Print window
  await app.waitText('Select Format');
  await app.press('Escape');
  // A new bill opens
  await app.waitText('Select Party');
  await app.press('Escape');
  await app.sleep(1.5);
  // Esc Close the empty bill that opened after the save
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving? -> Yes (when asked)
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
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
  await app.fill('input#fromDateFilter', '01-09-2026', { insideModal: true });
  await app.fill('input#toDateFilter', '30-09-2026', { insideModal: true });
  // Period 01-09-2026 to 30-09-2026
  await app.click('#btn-Ok', { insideModal: true });
  await app.sleep(3);
  await app.assertText('01-09-2026');
  await app.assertText('30-09-2026');
  // Select the Taxable row
  await app.click('xpath=//div[contains(@class,"ag-row")]//div[@col-id="Particulars"][contains(.,"Taxable")]', { note: 'Select the Taxable row' });
  // Enter: bill-wise details of Taxable
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Receiver Name');
  // Bill dated 30-09 (last day) is in the Sep period
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[normalize-space()="{ctx.b30}"]]');
  // Bill dated 01-10 is not in the Sep period
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-row")][.//div[normalize-space()="{ctx.b01}"]]');
  await app.screenshot('TC_GST_028_sep');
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
  await app.fill('input#fromDateFilter', '01-10-2026', { insideModal: true });
  await app.fill('input#toDateFilter', '31-10-2026', { insideModal: true });
  // Period 01-10-2026 to 31-10-2026
  await app.click('#btn-Ok', { insideModal: true });
  await app.sleep(3);
  // Select the Taxable row
  await app.click('xpath=//div[contains(@class,"ag-row")]//div[@col-id="Particulars"][contains(.,"Taxable")]', { note: 'Select the Taxable row' });
  // Enter: bill-wise details of Taxable
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Receiver Name');
  // 01-10 bill is in the Oct period (first day)
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[normalize-space()="{ctx.b01}"]]');
  // 30-09 bill is not in Oct
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-row")][.//div[normalize-space()="{ctx.b30}"]]');
  await app.screenshot('TC_GST_028');
  await app.cleanup(async () => {
    // Esc Close an open bill (if any)
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    // Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Put Sale BackDate Billing back to No
    await app.setSetting('Sale BackDate Billing = No');
  });
});
