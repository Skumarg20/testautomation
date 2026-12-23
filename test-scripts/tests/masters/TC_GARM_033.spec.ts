// TC_GARM_033: Opening stock of different sizes stays per size in barcode print and parameter stock (MBC-18320)
// Source YAML: test-cases/trades/trade_garment.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: masters   Priority: p1   Category: CORE
// Preconditions:
//   - Data: new item QA_Kurta (group QA_Garment) -> QA_Kurta_{now} in the existing QA_Shirt group (Garment = Design/Color/Size) of QA Garment
//   - Manual steps: save item -> 'Do you want to add item Opening' Yes -> opening S x3, M x2 -> Save -> Item List barcode icon; parameter stock view
//   - KB: jira:MBC-18320 (opening stock of different sizes shows one size with combined stock in barcode print and 'no parameter found' in F4 - To Do); jira:MBC-4084
// Expected:
//   - Barcode print lists S (3) and M (2) separately; parameter stock view shows both sizes
// Sources: specs copied: masters/TC_MCAU_041 / TC_GARM_028 (Create Item with Groups), TC_GARM_032 (Item List barcode icon), sales/TC_GARM_054 (variant list balanceQty per Size)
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

test('Opening stock per size → QA Garment → Create Item QA_Kurta in group Garment → Save → "Do you want to add item Opening" Yes → S x3, M x2 → Save → Item List barcode icon: S 3 and M 2 separate → sale variant list: S 3, M 2', { tag: ['@TC_GARM_033', '@p1', '@masters'] }, async ({ app }) => {
  test.fixme(true, 'The opening-stock window of a parameter (garment) item has never been recorded (how Size/Color rows are entered), the group name of QA_Shirt is only known from a spec note (Garment = Design/Color/Size), and MBC-18320 is still To Do (the expected per-size result is the open bug).');
  app.meta({ id: 'TC_GARM_033', createsData: true });
  await app.useCompany('QA Garment');
  await home(app);
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.press('F2');
  await app.waitText('Create Item');
  await app.fill('#txtProduct', 'QA_Kurta_{now}');
  await app.click('#unit');
  await app.press('P');
  await app.press('C');
  await app.press('S');
  await app.press('Enter');
  await app.press('Enter');
  await app.press('Space');
  await app.press('Enter');
  await app.press('Space', { target: '#taxxCategory' });
  await app.press('Enter');
  await app.fill('#txtcompName', 'Others');
  await app.press('Enter');
  await app.click('#Groupname');
  await app.press('Space');
  await app.waitText('Groups');
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Garment"]', { insideModal: true });
  await app.press('Enter', { optional: true });
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  await app.waitText('Do you want to add item Opening');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Opening rows: S x3, M x2 (Color Black)
  for (const [i, [size, qty]] of [['S', '3'], ['M', '2']].entries()) {
    await app.select(`xpath=(//ngb-modal-window//div[@row-index="${i}"]//select)[1]`, size, { optional: true });
    await app.fill(`xpath=//ngb-modal-window//div[@row-index="${i}"]//input[contains(@id,"qty") or contains(@id,"quantity")]`, qty, { insideModal: true });
    await app.press('Enter');
  }
  await app.press('F10');
  await app.sleep(3);
  // Item List barcode icon: one row per size
  await app.press('Escape', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await home(app);
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.fill('input#searchItems', 'QA_Kurta_{now}');
  await app.sleep(3);
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Kurta_{now}"]]');
  await app.click('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Kurta_{now}"]]//button[contains(@id,"arcode") or contains(@title,"arcode")]');
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="S"]][contains(.,"3")]');
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="M"]][contains(.,"2")]');
  await app.screenshot('TC_GARM_033');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await home(app);
  });
});
