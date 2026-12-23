// TC_CHEM_153: Purchase Return of a specific batch reduces only that batch
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: purchase   Priority: p1   Category: CORE
// Preconditions:
//   - Data: QA_B_A stock 10, QA_B_B stock 10 bought from QA_SUPPLIER -> the test buys two new batches of QA_BATCH_ITEM (QA Pharma Distribution) from QA_Supplier: QA153A{now} x10 and QA153B{now} x10, expiry 12/28
//   - Manual steps: Purchase > Return -> QA_SUPPLIER -> QA_BATCH_ITEM batch QA_B_B qty 3 -> Save
// Expected:
//   - QA_B_B stock 7, QA_B_A unchanged 10
// Sources: specs copied: purchase/TC_CHEM_152 (QA_BATCH_ITEM purchase with a new batch: #txt-batchLinkID-0, expiry, Batch Details), sales/TC_055 (QA_BATCH_ITEM batch window "Closing Qty."), accounting/TC_ACC_061 (Purchase > Return (+), Returns of Bills = Manual)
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

async function batchLine(app: App, row: number, batch: string, qty: string) {
  await app.press('Space', { target: `#txt-itemLinkID-${row}`, optional: true });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_BATCH_ITEM', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.fill(`#txt-batchLinkID-${row}`, batch, { insideModal: true });
  await app.press('Enter', { target: `#txt-batchLinkID-${row}` });
  await app.sleep(1.5);
  await app.press('Control+a', { target: 'input[id^="txt-expiryDate"]', optional: true });
  await app.fill('input[id^="txt-expiryDate"]', '12/28', { optional: true, insideModal: true });
  await app.press('Enter', { optional: true });
  await app.sleep(1);
  await app.press('Control+a', { target: `#txt-quantity-${row}` });
  await app.fill(`#txt-quantity-${row}`, qty, { insideModal: true });
  await app.press('Enter', { target: `#txt-quantity-${row}` });
  await app.press('Enter', { target: `#txt-free-${row}`, optional: true });
  await app.press('Control+a', { target: `#txt-salePurchaseRate-${row}` });
  await app.fill(`#txt-salePurchaseRate-${row}`, '80', { insideModal: true });
  await app.press('Enter', { target: `#txt-salePurchaseRate-${row}` });
  await app.press('Enter');
  await app.waitText('Batch Details', { optional: true, timeoutMs: 8000 });
  await app.fill('xpath=(//ngb-modal-window//input[contains(translate(@id,"MRP","mrp"),"mrp")])[1]', '120', { optional: true, insideModal: true });
  await app.fill('xpath=(//ngb-modal-window//input[contains(@id,"saleRate") or contains(@id,"rateA") or contains(@id,"RateA")])[1]', '100', { optional: true, insideModal: true });
  await app.press('Enter', { optional: true });
  await app.press('Enter', { optional: true });
  await app.sleep(2);
}

// Sale bill batch window of QA_BATCH_ITEM (TC_055): rows with batchName and the closing qty
async function saleBatchWindow(app: App) {
  await home(app);
  await app.press('Alt+n');
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_BATCH_ITEM', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.waitText('Closing Qty.');
  await app.sleep(2);
}

const batchQty = (batch: string, qty: string) => `xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="${batch}"]][.//div[@role="gridcell"][starts-with(normalize-space(.),"${qty}") and (normalize-space(.)="${qty}" or starts-with(normalize-space(.),"${qty}."))]]`;

test('Purchase return of one batch → QA Pharma Distribution → purchase QA_BATCH_ITEM batches QA153A x10 and QA153B x10 → Purchase > Return (+) → QA_Supplier → Manual → QA_BATCH_ITEM batch QA153B qty 3 → save → sale batch window: QA153B 7, QA153A 10', { tag: ['@TC_CHEM_153', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_153', createsData: true });
  await app.useCompany('QA Pharma Distribution');
  await app.ensureSetting('Expiry Date Required = Yes');
  await purchaseHeader(app, 'QA_Supplier', 'QA153-{now}');
  await batchLine(app, 0, 'QA153A{now}', '10');
  await batchLine(app, 1, 'QA153B{now}', '10');
  await savePurchase(app);
  // Return 3 of batch B
  await home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]/following-sibling::a[contains(@class,"addLInks")]');
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.waitText('Select Party');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.waitText('Bill Details');
  await app.select('#returnOfBill', 'Manual');
  await app.click('role=button:Ok', { insideModal: true });
  await app.sleep(2);
  await app.readValue('[formcontrolname="entryNo"]', 'rno');
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_BATCH_ITEM', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  // Batch window: pick QA153B
  await app.waitText('Closing Qty.');
  await app.click('xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName" and normalize-space()="QA153B{now}"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QA153B{now}")])[1]');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', '3', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-free-0', optional: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(2.5);
  await app.press('F10', { unlessText: 'Select Party' });
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.click('role=button:SAVE', { optional: true, insideModal: true });
  await app.waitText('Select Party');
  await app.press('Escape');
  await closeAll(app);
  // Batch stock: B 7 = 10 - 3, A unchanged 10
  await saleBatchWindow(app);
  await app.assertVisible(batchQty('QA153B{now}', '7'));
  await app.assertVisible(batchQty('QA153A{now}', '10'));
  await app.screenshot('TC_CHEM_153');
  await app.cleanup(async () => {
    await closeAll(app);
    // Return first, then the purchase
    await home(app);
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]', { optional: true });
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]', { optional: true });
    await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]', { optional: true });
    await app.sleep(3);
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Supplier"]][contains(.,"{ctx.rno}")])[1]//div[@col-id="tmp_LedgerName"]', { optional: true });
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_LedgerName" and normalize-space(.)="QA_Supplier"]][contains(.,"{ctx.rno}")])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]', { optional: true });
    await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { optional: true, insideModal: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await deletePurchase(app, 'QA153-{now}');
    await home(app);
  });
});
