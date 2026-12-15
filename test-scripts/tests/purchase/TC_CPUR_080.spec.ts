// TC_CPUR_080: 'Allow Modifications and Deletion in Purchase' = No blocks edit and delete of purchase bills
// Source YAML: test-cases/trades/common_purchase_stock.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: purchase   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Control Room > Allow Modifications and Deletion in Purchase = No (setting 4375, default No for every trade)
//   - Data: saved purchase bill (made by the test)
//   - Manual steps: Purchase > Bill list -> Edit; then Delete
//   - Open question (case): only support:MB-36883; no doc, registry shows no Angular use of 4375; backend/knowledge/control_room.yaml effect 'Branch: modify/delete in purchase; sent from head office'
//   - KB: registry setting 4375; support:MB-36883
// Expected:
//   - Edit and delete are not allowed with No; with Yes both work
// Sources: backend/knowledge/control_room.yaml (select#ddl4375, qa all No)
// Sources: specs copied: purchase/TC_CPUR_075 (purchase + list delete), TC_CPUR_078 (Modify pencil)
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

test('Allow Modifications and Deletion in Purchase = No → QA GST Billing General → setting No → purchase bill → list: Modify and Delete not allowed → setting Yes → Modify opens, Delete works', { tag: ['@TC_CPUR_080', '@p1', '@purchase'] }, async ({ app }) => {
  test.fixme(true, "What the user sees with 'Allow Modifications and Deletion in Purchase' = No is unknown: the KB describes it as a branch setting sent from head office, the QA baseline is already No in every company and TC_CPUR_075 deletes purchase bills with it - the expected block cannot be established.");
  app.meta({ id: 'TC_CPUR_080', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.ensureSetting('Allow Modifications and Deletion in Purchase = No');
  await purchaseHeader(app, 'QA_Supplier', 'QA080-{now}');
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-free-0' });
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.fill('#txt-salePurchaseRate-0', '100', { insideModal: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter');
  await savePurchase(app);
  await purchaseList(app);
  // No: no Modify pencil / no Delete in the row menu
  await app.assertNotVisible(`xpath=${purchaseRow('QA080-{now}')}//button[contains(@class,"edit")]`);
  await app.click(`xpath=${purchaseRow('QA080-{now}')}//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`);
  await app.assertNotVisible('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]');
  await app.press('Escape');
  // Yes: both work
  await app.setSetting('Allow Modifications and Deletion in Purchase = Yes');
  await purchaseList(app);
  await app.assertVisible(`xpath=${purchaseRow('QA080-{now}')}//button[contains(@class,"edit")]`);
  await deletePurchase(app, 'QA080-{now}');
  await app.assertNotVisible('xpath=//div[@role="row"]//div[@col-id="partyBillNo" and normalize-space(.)="QA080-{now}"]');
  await app.screenshot('TC_CPUR_080');
  await app.cleanup(async () => {
    await closeAll(app);
    await deletePurchase(app, 'QA080-{now}');
    await home(app);
  });
});
