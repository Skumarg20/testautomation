// TC_CMAS_148: Set Party wise Agency Discount from the ledger Others tab
// Source YAML: test-cases/trades/common_masters_admin.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: masters   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Party Wise Agency Discount = Yes (set by the test, put back after it)
//   - Manual steps: Ledger -> QA_PAD_Party -> Edit -> Others -> Discount -> Add Details -> Party wise Agency Discount -> Add Details -> QA_Agency_1 Disc 5 -> save -> Update; then a sale bill
//   - Data: party QA_PAD148_{now} created by the test; agency QA_Agency and item QA_Item_GST12 of the QA company
//   - KB: careportal:308446; ledger-and-account-masters.md#4-2 (grid Agency Name, Disc. %, Disc 2)
// Expected:
//   - Sale bill for QA_PAD_Party gives 5% on QA_Agency_1 items
// Sources: backend/knowledge/accounts.yaml Party Agency Discount (LedgerDiscountComponent, Discount sub window > 'Party Wise Agency Discount')
// Sources: specs copied: masters/TC_CMAS_029 (ledger Others > Discount > Add Details, sale bill for the party), TC_CMAS_149 (agency discount grid headers Agency / Disc)
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';

async function home(app: App) {
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
}

// Side-menu search (TC_CMAS_090 / TC_MCAU_039): hover the menu, type, click the full menu path
async function menu(app: App, search: string, path: string) {
  await home(app);
  await app.hover('#lft-dropdown');
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true });
  await app.sleep(1.5);
  await app.click(`xpath=//p[normalize-space()="${path}"]`, { insideModal: true });
  await app.sleep(3);
}

const listRow = (name: string) => `//div[@role="row"][.//div[normalize-space()="${name}"]]`;

// Item list narrowed to one item first (with many items the Edit/Delete of another row gets clicked)
async function itemList(app: App, item: string) {
  await home(app);
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.fill('input#searchItems', item);
  await app.sleep(3);
}

async function deleteItem(app: App, item: string) {
  await itemList(app, item);
  await app.click(`xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`, { optional: true });
  await app.click(`xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
}

test('Party-wise agency discount from the ledger → QA Grocery → Party Wise Agency Discount = Yes → create party QA_PAD148 → Others → Discount → Party wise Agency Discount → QA_Agency Disc 5 → save → sale bill for QA_PAD148 with a QA_Agency item → line discount 5%', { tag: ['@TC_CMAS_148', '@p1', '@masters'] }, async ({ app }) => {
  test.fixme(true, "The ledger Others > Discount > 'Party wise Agency Discount' sub-window (Add Details, agency row, Disc %) has never been recorded, and the agency of QA_Item_GST12 in QA Grocery is not documented. Confirm both on screen before enabling.");
  app.meta({ id: 'TC_CMAS_148', createsData: true });
  await app.useCompany('QA Grocery');
  await app.ensureSetting('Party Wise Agency Discount = Yes');
  await home(app);
  await app.press('Alt+l');
  await app.press('F2');
  await app.waitText('Create Party');
  await app.fill('#txtlegername', 'QA_PAD148_{now}');
  await app.click('#ddlstation', { optional: true });
  await app.fill('#ddlstation', 'Oth', { optional: true });
  await app.press('Enter');
  await app.fill('#txtMobile', '{{mobile}}');
  await app.click('xpath=//a[normalize-space()="Others"]');
  await app.click('xpath=//label[normalize-space()="Discount"]/following::button[1]');
  await app.clickText('Party wise Agency Discount', { insideModal: true });
  await app.click('xpath=(//ngb-modal-window)[last()]//button[contains(normalize-space(),"Add Details")]', { optional: true, insideModal: true });
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][contains(normalize-space(),"Agency")]');
  await app.dblclick('xpath=((//ngb-modal-window)[last()]//div[@role="row"][contains(.,"QA_Agency")]//div[@role="gridcell"])[2]', { insideModal: true });
  await app.press('Control+a');
  await app.press('5');
  await app.press('Enter');
  await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btn-Save" or contains(normalize-space(),"Save")]', { insideModal: true });
  await app.click('xpath=(//ngb-modal-window)[last()]//button[@id="btn-Save" or contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Sale bill for the party
  await home(app);
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', unlessText: 'Select Party' });
  await app.waitText('Select Party');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_PAD148_{now}', { insideModal: true });
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_PAD148_{now}"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.waitText('Closing Qty.', { optional: true, timeoutMs: 3000 });
  await app.press('Enter', { optional: true });
  await app.sleep(2);
  // Line discount 5%
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1"][contains(.,"5.00")]');
  await app.screenshot('TC_CMAS_148');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await home(app);
  });
});
