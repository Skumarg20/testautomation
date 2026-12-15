// TC_CPUR_129: Convert a purchase quotation into a purchase bill from the pending window
// Source YAML: test-cases/trades/common_purchase_stock.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: purchase   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Purchase Quotation = Yes (TC_CPUR_127; set by the test, put back after it)
//   - Data: purchase quotation of the supplier -> the test makes one: 6 x QA_Item_GST12 at 100 for QA_Supplier (QA GST Billing General): 600 + 12% = 672.00
//   - Manual steps: Purchase > Bill(+) -> supplier -> Invoice No. and Date -> pending window -> Enter twice to see pending quotations -> tick quotation -> Save -> tick items -> load -> Save bill
//   - KB: careportal:308770#0, codekb md sales-purchase/01 F4 (quotation->bill itemLoadedFrom 24)
// Expected:
//   - Quotation items load into the bill; the saved bill raises stock and credits the supplier
// Sources: specs copied: purchase/TC_CPUR_127 (Purchase > Quotation menu), TC_CPUR_100 (order create from its list, pending window Space + F10), TC_CPUR_075 (Item list stock, supplier balance in Select Party)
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

test('Quotation to purchase bill → QA GST Billing General → Purchase Quotation = Yes → quotation QA_Supplier 6 x QA_Item_GST12 @100 → purchase bill → pending window → Enter twice → tick the quotation → Save → items → load → 672.00 → save → stock +6, supplier balance changed', { tag: ['@TC_CPUR_129', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_129', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.ensureSetting('Purchase Quotation = Yes');
  await app.reload();
  // Stock and supplier balance before
  await home(app);
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.fill('input#searchItems', 'QA_Item_GST12');
  await app.sleep(3);
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening"]', 's');
  await home(app);
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(3);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="LedgerName" and normalize-space(.)="QA_Supplier"]]//div[@col-id="0"]', 'b');
  await app.press('Escape');
  // Quotation
  await home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Quotation"]');
  await app.waitText('Quotation');
  await app.press('F2');
  await app.waitText('Select Party');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.readValue('[formcontrolname="entryNo"]', 'qno');
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', '6', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-free-0', optional: true });
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', '100', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { unlessText: 'Select Party' });
  await app.waitText('Select Party');
  await app.press('Escape');
  await closeAll(app);
  // Purchase bill: pending window -> Enter twice -> pending quotations
  await purchaseHeader(app, 'QA_Supplier', 'QA129-{now}');
  await app.waitText('Pending');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="row"][contains(.,"{ctx.qno}")]//div[@col-id="entryNo"]', { insideModal: true });
  await app.press('Space');
  await app.press('F10');
  await app.sleep(3);
  // Items window: load
  await app.press('F10');
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST12")]');
  // 6 x 100 + 12% = 672.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"672.00")]');
  await savePurchase(app);
  // Stock +6
  await home(app);
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.fill('input#searchItems', 'QA_Item_GST12');
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening" and normalize-space(.)="{ctx.s+6}"]');
  // Supplier credited: balance changed
  await home(app);
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(3);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="LedgerName" and normalize-space(.)="QA_Supplier"]]//div[@col-id="0" and normalize-space(.)="{ctx.b}"]');
  await app.press('Escape');
  await app.screenshot('TC_CPUR_129');
  await app.cleanup(async () => {
    await closeAll(app);
    await deletePurchase(app, 'QA129-{now}');
    await home(app);
  });
});
