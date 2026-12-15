// TC_CPUR_122: A challan already converted into a bill is not shown again as pending
// Source YAML: test-cases/trades/common_purchase_stock.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: purchase   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Purchase Challan = Yes; Load Pending Challan = Selection (set by the test, put back after it)
//   - Data: purchase challan converted into a bill -> the test makes a challan of 10 x QA_Item_GST12 at 100 for QA_Supplier (QA GST Billing General) and converts it
//   - Manual steps: new purchase bill for the same supplier -> pending challan window; Report -> Pending Challan (/report/pendingPurchasechallan)
//   - KB: jira:MBC-18149, registry menu 888989279 'Pending Challan' /report/pendingPurchasechallan
// Expected:
//   - The converted challan is listed neither in the pending window nor in the Pending Challan report
// Sources: specs copied: purchase/TC_CPUR_120 (challan create from the Challan list, pending challan window, Pending Challan Item), TC_CPUR_100 (pending window row select Space + F10), TC_CPUR_124 (delete of a bill made from a challan offers "Delete Bill & Challan")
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
async function savePurchase(app: App) {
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

test('Converted challan not pending again → QA GST Billing General → Purchase Challan = Yes → challan QA_Supplier 10 x QA_Item_GST12 → purchase bill → pending challan → load → save → new purchase bill for QA_Supplier: challan not in the pending window → Pending Challan report: challan not listed', { tag: ['@TC_CPUR_122', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_122', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.ensureSetting('Purchase Challan = Yes');
  await app.ensureSetting('Load Pending Challan = Selection');
  // Challan
  await home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Challan"]');
  await app.waitText('Purchase Challan List');
  await app.press('F2');
  await app.waitText('Select Party');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.readValue('[formcontrolname="entryNo"]', 'cno');
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { optional: true });
  await app.press('Space', { unlessText: 'Select Item' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', '10', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-free-0' });
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', '100', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('F10');
  await app.clickText('Save', { optional: true, insideModal: true });
  await app.waitText('aved successfully');
  await closeAll(app);
  // Convert it into a purchase bill
  await purchaseHeader(app, 'QA_Supplier', 'QA122-{now}');
  await app.waitText('Pending');
  await app.click('xpath=//ngb-modal-window//div[@role="row"][contains(.,"{ctx.cno}")]//div[@col-id="entryNo"]', { insideModal: true });
  await app.press('Space');
  await app.press('F10');
  await app.waitText('Pending Challan Item');
  await app.press('F10');
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST12")]');
  await savePurchase(app);
  // New purchase bill for the same supplier: the converted challan is not pending
  await purchaseHeader(app, 'QA_Supplier', 'QA122B-{now}');
  await app.waitText('Pending', { optional: true, timeoutMs: 8000 });
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"{ctx.cno}")]');
  await app.screenshot('TC_CPUR_122_window');
  await closeAll(app);
  // Pending Challan report
  await app.goto('/report/pendingPurchasechallan');
  await app.sleep(4);
  await app.clickText('OK', { optional: true });
  await app.press('F10', { optional: true });
  await app.sleep(4);
  await app.assertNotVisible('xpath=//div[@role="row"][contains(.,"{ctx.cno}")][contains(.,"QA_Supplier")]');
  await app.screenshot('TC_CPUR_122');
  await app.cleanup(async () => {
    await closeAll(app);
    // Delete the bill and its challan
    await purchaseList(app);
    await app.click(`xpath=${purchaseRow('QA122-{now}')}//div[@col-id="tmp_LedgerName"]`, { optional: true });
    await app.click(`xpath=${purchaseRow('QA122-{now}')}//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { optional: true });
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { optional: true, insideModal: true });
    await app.clickText('Delete Bill & Challan', { optional: true, insideModal: true });
    await app.clickText('Yes', { optional: true, insideModal: true });
    await app.sleep(3);
    await home(app);
  });
});
