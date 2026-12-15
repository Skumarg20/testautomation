// TC_CPUR_089: Purchase import from Excel with a saved method maps items and loads the bill
// Source YAML: test-cases/trades/common_purchase_stock.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: purchase   Priority: p1   Category: SUPPORTING
// Preconditions:
//   - Data: Excel purchase file of QA_ items; import method 'QA_Purchase Import' created
//   - Manual steps: F11 -> Import from 'Purchase Import from Excel' -> Method -> File Path -> Show un-matched 'All' -> Save -> Item Mapping -> map -> load -> Save bill
//   - KB: careportal:296951#3
// Expected:
//   - Item Mapping window lists file items; after mapping, items load in the grid with file qty and rate; bill saves
// Sources: specs copied: purchase/TC_CPUR_088 (F11 in Invoice No. opens the Import Bill window), TC_CPUR_090 (Import From / method warning)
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

test('Purchase import from Excel → QA GST Billing General → purchase bill QA_Supplier → Invoice No. F11 → Import From "Purchase Import from Excel" → method QA_Purchase Import → file → Show un-matched All → Save → Item Mapping lists the file items → map → load → grid has file qty/rate → save', { tag: ['@TC_CPUR_089', '@p1', '@purchase'] }, async ({ app }) => {
  test.fixme(true, "Needs the Excel purchase file and the saved import method 'QA_Purchase Import'; neither exists in the repo, and file upload is not ported to the Playwright library (PORT_NOTES).");
  app.meta({ id: 'TC_CPUR_089', createsData: true });
  await app.useCompany('QA GST Billing General');
  await home(app);
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.click('input[id^="txtentryNo"]');
  await app.press('F11');
  await app.waitText('Import');
  await app.clickText('Purchase Import from Excel', { optional: true, insideModal: true });
  await app.clickText('QA_Purchase Import', { insideModal: true });
  // (file path: data/purchase/QA_purchase_import.xlsx - to be added)
  await app.clickText('Save', { insideModal: true });
  await app.waitText('Item Mapping');
  await app.screenshot('TC_CPUR_089');
  await app.cleanup(async () => { await closeAll(app); });
});
