// TC_CMAS_145: Agency General Discount with a From and To month is applied in the bill
// Source YAML: test-cases/trades/common_masters_admin.yaml (draft case, no YAML steps; written by hand from the sources below)
// Module: masters   Priority: p1   Category: CORE
// Preconditions:
//   - Manual steps: Agency General Discount -> QA_Agency_1 -> 10% -> From this month, To next month -> Esc; then a sale bill with an item of QA_Agency_1
//   - Data: QA_Agency (QA Grocery) and an item of it created by the test (QA_AGD145_{now})
//   - KB: careportal:307449
// Expected:
//   - The bill line gets 10% discount
// Sources: backend/knowledge/extra/inventory_more.yaml Agency General Discount (/mstr/agency-general-discount, columns <Agency> Name / Retailers Disc / Disc 2 / Stockists ..., date range, rows saved one by one)
// Sources: specs copied: sales/TC_SALE_314 (verified Create Item in QA Grocery with QA_Agency), masters/TC_CMAS_029 (discount check on the bill line)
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

test('Agency General Discount with a month range → QA Grocery → item of QA_Agency → Master > Discount Master > Agency General Discount → QA_Agency Disc 10, From this month To next month → Esc → sale bill with the item → line discount 10%', { tag: ['@TC_CMAS_145', '@p1', '@masters'] }, async ({ app }) => {
  test.fixme(true, 'The Agency General Discount grid has one Disc column per party type (Retailers / Stockists / Distributors / Others) and a date range; which party type a bill party falls under and how the From/To month is entered are not in the KB. Confirm on screen before enabling.');
  app.meta({ id: 'TC_CMAS_145', createsData: true });
  await app.useCompany('QA Grocery');
  await app.goto('/mstr/agency-general-discount');
  await app.waitText('Retailers');
  await app.fill('input#searchItems', 'QA_Agency');
  await app.sleep(2);
  await app.dblclick('xpath=(//div[@role="row"][contains(.,"QA_Agency")]//div[@role="gridcell"][not(@col-id="ItemCompName")])[1]');
  await app.press('Control+a');
  await app.press('1');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Sale bill with an item of QA_Agency: 10% line discount
  await home(app);
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1"][contains(.,"10.00")]');
  await app.screenshot('TC_CMAS_145');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await home(app);
  });
});
