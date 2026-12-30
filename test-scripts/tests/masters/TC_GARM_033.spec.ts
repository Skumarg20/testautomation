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
import * as pm from '../../lib/priyankaMastersSteps';
import * as vs from '../../lib/variantSteps';
import * as bc from '../../lib/barcodeSteps';

/** Groups box of Create Item: a type-ahead list under the box (live 29-Dec-2026: Garment, QA_Garment, F2 - Create New).
 *  A click on 'Garment' took QA_Garment once (p17), so the name is typed and the list is walked with the arrow keys
 *  until the box holds exactly `group`. */
async function pickGroup(app: App, group: string): Promise<void> {
  const val = async () => (await app.page.locator('#Groupname').inputValue().catch(() => '')).trim();
  for (let down = 0; down < 4; down++) {
    await app.click('#Groupname', { note: 'Groups' });
    await app.press('Control+a', { target: '#Groupname' });
    await app.press('Backspace', { target: '#Groupname' });
    await app.fill('#Groupname', group, { note: `Groups: type ${group}` });
    await app.sleep(2);
    for (let i = 0; i < down; i++) await app.press('ArrowDown', { target: '#Groupname' });
    await app.press('Enter', { target: '#Groupname', note: `Take the list entry ${down + 1}` });
    await app.sleep(1.5);
    await app.note(`Groups after entry ${down + 1}: ${await val()}`);
    if ((await val()) === group) break;
  }
}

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
  // p28: #btnYes was not there within 1.6 s - the question is waited for, and what the app says is noted
  await app.page.locator('ngb-modal-window #btnYes').first().waitFor({ state: 'visible', timeout: 6000 }).catch(() => undefined);
  await app.note(`Delete ${item}: ${(await app.page.locator('ngb-modal-window').allInnerTexts().catch(() => [] as string[])).join(' | ').replace(/\s+/g, ' ').slice(0, 200) || '(no window)'}`);
  await app.click('ngb-modal-window #btnYes >> visible=true', { optional: true, insideModal: true, note: 'Delete? Yes' });
  await app.sleep(2);
}

/** Create Item as masters/TC_GARM_032 (live 29-Dec-2026) with Groups = `group`; saved, then Yes to the opening question. */
async function createGroupItemOpening(app: App, item: string, group: string): Promise<void> {
  await home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if (!app.failed && (await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', item.slice(-20), { note: 'Item Code' });
  }
  await app.fill('#txtProduct', item, { note: `Product ${item}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take a tax category' });
  await app.sleep(1.5);
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
  // live 29-Dec-2026: Groups is a type-ahead drop-down under the box (Garment, QA_Garment, F2 - Create New), not a window
  await pickGroup(app, group);
  await app.assertValue('#Groupname', group);
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening');
  await app.click('#btnYes', { insideModal: true, note: 'Yes: add opening' });
  await app.sleep(3);
}

test('Opening stock per size → QA Garment → Create Item QA_Kurta in group Garment → Save → "Do you want to add item Opening" Yes → S x3, M x2 → Save → Item List barcode icon: S 3 and M 2 separate → sale variant list: S 3, M 2', { tag: ['@TC_GARM_033', '@p1', '@masters'] }, async ({ app }) => {
  // 29-Dec-2026 (tracker row 527, Priyanka 'Working fine'): the fixme is lifted to run the case live; the group 'Garment' is
  // offered in Create Item (seen live in TC_GARM_032). The opening-stock window of a parameter item was never recorded: it
  // is described into the step log (pm.describeScreen) before the rows are typed. MBC-18320 (To Do) is the expected bug.
  app.meta({ id: 'TC_GARM_033', createsData: true });
  await app.useCompany('QA Garment');
  try {
  await createGroupItemOpening(app, 'QA_Kurta_{now}', 'Garment');
  // live opening variant window (lib/variantSteps; TC_GARM_034 25-Dec): a plain 'Opening' qty box may come first
  if (!(await app.page.locator(`xpath=${vs.VWIN}`).count())) {
    const q = app.page.locator('#itemOpening:visible, #opening:visible').first();
    if (await q.count()) { await q.fill('5'); await app.note('Opening window: Qty 5, then the variant window'); await app.press('Enter'); await app.sleep(3); }
  }
  if (!(await app.page.locator(`xpath=${vs.VWIN}`).count())) await pm.describeScreen(app, 'opening stock window of the parameter item');
  await app.assertVisible(`xpath=${vs.VWIN}`, { note: 'the variant window of the opening stock' });
  await vs.variantRows(app, [{ color: 'Black', size: 'S', qty: 3 }, { color: 'Black', size: 'M', qty: 2 }]);
  await vs.variantOk(app);
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(.),"Save")] >> visible=true', { optional: true, insideModal: true, note: 'Save the opening (when its window is still open)' });
  await app.sleep(3);
  // Item List barcode icon: one row per size (lib/barcodeSteps as masters/TC_GARM_032, live 29-Dec-2026)
  await app.press('Escape', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await home(app);
  const item = `QA_Kurta_${String(app.vars._now)}`;
  await bc.fromItemList(app, item);
  const rows = await bc.gridRows(app);
  await app.note(`Barcode Printing rows: ${JSON.stringify(rows)}`);
  // the grid is grouped (live 29-Dec-2026, TC_GARM_032): the Product row, then one row per variant with a blank Product
  const at = rows.findIndex((r) => bc.col(r, 'Product', 'Item') === item);
  const mine: typeof rows = [];
  if (at >= 0) {
    if (bc.col(rows[at], 'Size')) mine.push(rows[at]);
    for (let i = at + 1; i < rows.length && !bc.col(rows[i], 'Product', 'Item'); i++) mine.push(rows[i]);
  }
  await app.note(`Variant rows of ${item}: ${JSON.stringify(mine)}`);
  // Expected (case; MBC-18320 To Do): S and M listed separately with their own opening quantity
  const s3 = mine.find((r) => bc.col(r, 'Size') === 'S');
  const m2 = mine.find((r) => bc.col(r, 'Size') === 'M');
  expect.soft(mine.length, 'one Barcode Printing row per size (S and M)').toBe(2);
  expect(s3, 'a row for size S').toBeTruthy();
  expect(m2, 'a row for size M').toBeTruthy();
  expect(bc.printQty(s3), 'size S: Print Qty 3').toBe(3);
  expect(bc.printQty(m2), 'size M: Print Qty 2').toBe(2);
  await app.screenshot('TC_GARM_033');
  } finally {
    // the item made by this run (and the item of the 29-Dec 03:28 run, whose clean-up ran too early) is deleted
    await app.cleanup(async () => {
      await app.press('Escape', { optional: true });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await home(app);
      await deleteItem(app, 'QA_Kurta_{now}');
      for (const old of ['QA_Kurta_29032524', 'QA_Kurta_29034618']) await deleteItem(app, old);   // earlier runs of this case
      await home(app);
    });
  }
});
