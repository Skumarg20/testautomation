// TC_GARM_047: Edit a saved purchase - change one variant's qty, variant stock follows
// Source YAML: test-cases/trades/trade_garment.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: purchase   Priority: p1   Category: CORE
// Preconditions:
//   - Data: saved purchase QA_Shirt S/Black x3, M/Black x2, no sales -> the test buys its own: S/Black x3 and M/Red x2 (M/Black is not a QA_Shirt variant; Red/M is)
//   - Manual steps: open bill -> line -> variant window -> M/Black qty 5 -> Save bill -> Stock Summary Parameter wise
//   - KB: 09-inventory-barcode-batch-serial.md 2.3 part-3 (PurchaseParameterizeDetails stores purchase, sale and balance qty per parameter)
// Expected:
//   - Line qty 8; M/Black stock 5, S/Black 3
// Sources: careportal:307766#7 (purchase 'Selected Product' window), onedrive Parrameter_Wise_Inventory_v1.1.docx#2.5 (variant popup OK / Cancel, total qty)
// Sources: specs copied: test-scripts/tests/purchase/TC_GARM_038 / TC_GARM_045 (QA Garment purchase, variant window), TC_CPUR_078 (Modify pencil), TC_CPUR_075 (list delete)
// Sources: backend/config/qa_data.json (QA_Shirt variants Black/S, Red/M, Blue/L, White/XL)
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

// Purchase > Bill: QA_Shirt -> 'Selected Product' window; variant rows as [size, color, qty] (careportal:307766#7:
// Size / Color dropdowns, Qty, OK; row selectors as in TC_GARM_045)
async function buyShirtVariants(app: App, inv: string, rows: [string, string, string][]) {
  await purchaseHeader(app, 'QA_Supplier', inv);
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Shirt', { insideModal: true });
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Shirt"]');
  await app.press('Enter', { target: 'input#searchItems' });
  await app.waitText('Selected Product');
  await app.sleep(2);
  for (const [i, [size, color, qty]] of rows.entries()) {
    await app.select(`xpath=(//ngb-modal-window//div[@row-index="${i}"]//select)[1]`, size);
    await app.select(`xpath=(//ngb-modal-window//div[@row-index="${i}"]//select)[2]`, color);
    await app.fill(`xpath=//ngb-modal-window//div[@row-index="${i}"]//input[contains(@id,"qty") or contains(@id,"quantity")]`, qty, { insideModal: true });
    await app.press('Enter');
    await app.sleep(1);
  }
  await app.click('xpath=(//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok" or contains(normalize-space(),"Save")])[last()]', { insideModal: true });
  await app.sleep(2);
}

// Purchase Bill list -> Modify (pencil) -> qty cell + Enter reopens the variant window of line 1
async function reopenVariants(app: App, inv: string) {
  await purchaseList(app);
  await app.click(`xpath=${purchaseRow(inv)}//div[@col-id="tmp_LedgerName"]`);
  await app.sleep(1);
  await app.click(`xpath=${purchaseRow(inv)}//button[contains(@class,"edit")]`);
  await app.sleep(4);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]');
  await app.press('Enter');
  await app.waitText('Selected Product');
  await app.sleep(2);
}

const variantRow = (size: string, color: string) => `//ngb-modal-window//div[@role="row"][.//select[option[@selected or @value][normalize-space()="${size}"]] or contains(.,"${size}")][contains(.,"${color}")]`;

test('Change one variant qty in a saved purchase → QA Garment → purchase QA_Shirt S/Black x3 + M/Red x2 → save → Purchase Bill list → Modify → variant window: M/Red qty 5 → OK → save → reopen: line qty 8, M/Red 5, S/Black 3', { tag: ['@TC_GARM_047', '@p1', '@purchase'] }, async ({ app }) => {
  test.fixme(true, "The purchase 'Selected Product' variant window has never been recorded or run: the row controls (Size/Color dropdowns, qty box, OK) come from the KB description only, and how a saved bill's variant row is changed is in no source. Confirm on screen before enabling.");
  app.meta({ id: 'TC_GARM_047', createsData: true });
  await app.useCompany('QA Garment');
  await buyShirtVariants(app, 'QAG047-{now}', [['S', 'Black', '3'], ['M', 'Red', '2']]);
  // Line qty 5 = 3 + 2
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"5.00")]]');
  await savePurchase(app);
  // Modify: M/Red 2 -> 5
  await reopenVariants(app, 'QAG047-{now}');
  await app.fill(`xpath=(${variantRow('M', 'Red')})[1]//input[contains(@id,"qty") or contains(@id,"quantity")]`, '5', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
  await app.click('xpath=(//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok" or contains(normalize-space(),"Save")])[last()]', { insideModal: true });
  await app.sleep(2);
  // Line qty 8 = 3 + 5
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="quantity" and contains(.,"8.00")]]');
  await savePurchase(app);
  // Reopen: the saved bill keeps line qty 8 and the variant quantities S/Black 3, M/Red 5
  await reopenVariants(app, 'QAG047-{now}');
  await app.assertVisible(`xpath=(${variantRow('M', 'Red')})[1]//input[(contains(@id,"qty") or contains(@id,"quantity"))][@value="5" or @value="5.00"] | (${variantRow('M', 'Red')})[1]//div[@col-id="qty"][starts-with(normalize-space(),"5")]`);
  await app.assertVisible(`xpath=(${variantRow('S', 'Black')})[1]//input[(contains(@id,"qty") or contains(@id,"quantity"))][@value="3" or @value="3.00"] | (${variantRow('S', 'Black')})[1]//div[@col-id="qty"][starts-with(normalize-space(),"3")]`);
  await app.screenshot('TC_GARM_047');
  await app.cleanup(async () => {
    await closeAll(app);
    await deletePurchase(app, 'QAG047-{now}');
    await home(app);
  });
});
