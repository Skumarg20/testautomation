// TC_MFG_025: Edit a used BOM: delete a raw row; edit an unused BOM: change raw qty and Save   (P2)
// Source: test-cases/library/manufacturing.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Garment (sheet). Control Room 'Bill Of Material(BOM)' = Yes for the test (app.setSetting; put back by the fixture).
// Test data the script makes itself (fresh names per run): QA_RM_A_025_<time> (Rate A 150, opening 100),
// QA_RM_B_025_<time> (Rate A 80, opening 50), QA_FG_025_<time> and QA_FGU_025_<time> (Rate A 400, opening 0; two
// finished items because a second BOM of the same FG is refused, TC_MFG_008).
// BOMs: 'QA BOM 025_<time>' (unused) = QA_FG 1 <- RM_A 2 + RM_B 1; 'QA BOM USED 025_<time>' = QA_FGU 1 <- RM_A 2 + RM_B 1,
// with a Material Issue of 1 set (RM_A 2, RM_B 1) and a Material Receive of QA_FGU 1 saved against it.
// QUESTION: pack K4 says "used" is computed per component item, not per BOM; both BOMs share QA_RM_A / QA_RM_B (the sheet
// gives both the same raw rows), so the unused BOM's Update may also be refused as "Already Used". The sheet's expected
// "Record updated successfully." is asserted.
// Screens: 'Update Material Master' and its Update button (billofmaterialmaster.html:128), row Edit / Delete buttons by
// their names (bom_master.py, bom_grids.py) - not seen live.
// Clean-up: the receive, the issue and both BOMs are deleted; QA_FG / QA_FGU are deleted when the app allows it.
// Data left behind: QA_RM_A / QA_RM_B (opening stock cannot be deleted).
// Destructive: creates items, two BOMs, an issue and a receive; changes the unused BOM; all in QA Garment.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';

// ------------------------------------------------------------------------------------------------ local steps
// lib/ has no manufacturing steps, so they are written here (GUIDE rule 1). Selectors: ai-projects
// e2e/pages/manufacturing/*.py and backend/knowledge/e2e_specs/manufacturing-module.md (from the Angular source; the
// module was never seen live with its switch on). Item form, Opening window and Item List stock as
// inventory/TC_INV_017 and lib/testData.ensureItem; voucher grid cells as lib/purchaseSteps.
const CO = 'QA Garment';
const BOM_SWITCH = 'Bill Of Material(BOM)';
const CONV_SWITCH = 'One To Many & Many To One required?';
const PROD = 'Production Department';
const MODAL = 'ngb-modal-window';
const SEARCH = 'input[placeholder="Search here.."]';
const ROW = (n: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${n}"]]`;
/** 'Single Item Refresh' icon of the item's row (as TC_INV_017; TODO live: its exact attributes are not recorded). */
const REFRESH = (n: string) => `xpath=(${ROW(n)}//button[contains(@title,"Refresh") or contains(@ngbtooltip,"Refresh") or contains(@mattooltip,"Refresh") or contains(@class,"refresh")] | //button[contains(@title,"Single Item Refresh") or contains(normalize-space(.),"Single Item Refresh")])[1]`;
/** Cell `col` of the ag-Grid row (inside `scope`) that shows `text`: matched by row-index, as the grid draws a row in
 *  several containers (pinned / centre). */
const cellOf = (scope: string, text: string, col: string) =>
  `xpath=(${scope}//div[@role="row"][@row-index=(${scope}//div[@role="row"][.//div[normalize-space()="${text}"]]/@row-index)]//div[@col-id="${col}"])[1]`;
const BOM_ROW = (n: string) => `//div[@role="row"][.//div[@col-id="bomName"][normalize-space()="${n}"]]`;
const rowButton = (row: string, name: string) =>
  `xpath=(${row}//button[@title="${name}" or @aria-label="${name}" or normalize-space()="${name}" or @ngbtooltip="${name}"])[1]`;
const RAW_WIN = `(//${MODAL}[contains(.,"Raw Materials Consumed")])[last()]`;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const visible = (app: App, sel: string) => app.page.locator(sel).first().isVisible().catch(() => false);

/** Text of every open window, top one first. */
async function windowsText(app: App): Promise<string> {
  return String(await app.page.evaluate((m) => ([...document.querySelectorAll(m)] as HTMLElement[])
    .filter((e) => e.getClientRects().length).reverse().map((e) => (e.innerText || '').replace(/\s+/g, ' ')).join(' || '), MODAL).catch(() => ''));
}

/** Side menu Stock Management > `group` > `entry` (menu.py: Bill of Materials > Material Master / Material Issue /
 *  Material Received; Conversion > One to many / Many to one). TODO live: the sub-menu links. */
async function stockMenu(app: App, group: 'Bill of Materials' | 'Conversion', entry: string): Promise<void> {
  await os.home(app);
  const groupLink = `xpath=//a[${pur.sameText(group)}]`;
  const entryLink = `xpath=//a[${pur.sameText(entry)}]`;
  if (!(await visible(app, groupLink))) await app.click('nav.stock', { note: 'Side menu: Stock Management' });
  await app.sleep(1.5);
  if (!(await visible(app, entryLink))) await app.click(groupLink, { note: `Stock Management > ${group}` });
  await app.sleep(1.5);
  await app.click(entryLink, { note: `${group} > ${entry}` });
  await app.sleep(3);
}

/** In the open selection window (party / item): search `name` and take its row (click, Enter if still open). */
async function pickInWindow(app: App, name: string): Promise<void> {
  const box = `xpath=(//${MODAL}//input[@id="SearchBox" or @id="searchItems" or contains(@placeholder,"Search")])[last()]`;
  const hit = `xpath=(//${MODAL}//div[@col-id][${pur.sameText(name)}])[1]`;
  await app.fill(box, name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(hit, { insideModal: true, note: `Take ${name}` });
  await app.sleep(1);
  if (!app.failed && (await visible(app, hit))) await app.press('Enter', { note: `Enter takes ${name}` });
  await app.sleep(2.5);
}

/** Master > Inventory Master > Item (Alt+I): the Item List, filtered to `search`. */
async function itemList(app: App, search = ''): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Item (Item List, Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  if (search) {
    await app.fill(SEARCH, search, { note: `Search ${search}` });
    await app.sleep(3);
  }
}

/** Esc out of an open form (Yes when asked) and go to the dashboard. */
async function closeForm(app: App): Promise<void> {
  await app.press('Escape', { optional: true, note: 'Esc' });
  await app.sleep(1);
  await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true, note: 'Yes, leave (when asked)' });
  await app.sleep(1.5);
  await os.home(app);
}

type ItemSpec = { name: string; rate: number; opening?: number; conversion?: number };
/** Master > Item > F2: Product, Unit PCS, the first HSN and tax category, Company Others (lib/testData.ensureItem),
 *  Rate A `rate`, Conversion when given (#txtunitConversion, items.py); Save; opening stock `opening` in Main Store
 *  through the Opening window (TC_INV_017) or No. */
async function createItem(app: App, it: ItemSpec): Promise<void> {
  await itemList(app);
  await app.press('F2', { note: 'Create Item (F2)' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', it.name.slice(0, 20), { note: 'Item Code (shown by a setting): the name' });
  }
  await app.fill('#txtProduct', it.name, { note: `Product ${it.name}` });
  await app.click('#unit', { note: 'Unit' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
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
  await app.fill(`xpath=//${MODAL}//input[@id="SearchBox" or contains(@placeholder,"Search")]`, 'Others', { insideModal: true });
  await app.sleep(2);
  await app.click(`xpath=//${MODAL}//div[@role="gridcell"][normalize-space()="Others"]`, { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
  await app.fill('#txtratea', it.rate, { note: `Rate A ${it.rate}` });
  if (it.conversion !== undefined) await app.fill('#txtunitConversion', it.conversion, { note: `Conversion ${it.conversion}` });
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'F10 Save' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: the opening stock question' });
  if (it.opening) {
    const toasts = os.watchToasts(app);
    await app.click('#btnYes', { insideModal: true, note: 'Yes: add opening' });
    await app.waitText('Opening Qty');
    await app.sleep(1.5);
    await app.fill('#opening', it.opening, { insideModal: true, note: `Opening Qty. ${it.opening}` });
    await app.click(`${MODAL} #btnSave >> visible=true`, { insideModal: true, note: 'Save (Opening)' });
    await app.sleep(3);
    halt(app);
    expect(await toasts(), `opening ${it.opening} of ${it.name}: 'Stock Updated Successfully'`).toMatch(/Stock Updated Successfully/i);
  } else {
    await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
    await app.sleep(2);
  }
  await closeForm(app);
}

/** Item List: the item's row -> 'Single Item Refresh' -> list reloaded -> the Stock column (col-id Opening), as TC_INV_017. */
async function stockOf(app: App, name: string): Promise<number> {
  await itemList(app, name);
  await app.click(`xpath=${ROW(name)}//div[@col-id="Product"]`, { note: `Row ${name}` });
  const toasts = os.watchToasts(app);
  await app.click(REFRESH(name), { note: "'Single Item Refresh' icon" });
  await app.sleep(3);
  halt(app);
  expect(await toasts(), `toast '${name} Refreshed Successfully'`).toMatch(/Refreshed Successfully/i);
  await itemList(app, name);
  const v = await app.readValue(`xpath=${ROW(name)}//div[@col-id="Opening"]`, 'stock', { note: `Stock of ${name} (main store)` });
  halt(app);
  return os.num(v);
}

/** Clean-up: Item List -> the item's row -> Delete (#Griddeletetbtn, item-master-crud.md) -> Yes. Every step optional:
 *  an item with opening stock or transactions is refused ('Opening Available In Main Store') and stays. */
async function deleteItem(app: App, name: string): Promise<void> {
  await itemList(app, name);
  await app.click(`xpath=${ROW(name)}//div[@col-id="Product"]`, { optional: true, note: `Row ${name}` });
  await app.click('button[id^="Griddeletetbtn"] >> visible=true', { optional: true, note: `Delete item ${name}` });
  await app.sleep(1.5);
  await app.click(`${MODAL} #btnYes >> visible=true`, { optional: true, insideModal: true, note: 'Yes' });
  await app.sleep(2);
  await os.home(app);
}

type Bom = { name: string; fg: string; qty: number; raws: [string, number][] };
/** Stock Management > Bill of Materials > Material Master (list heading 'Material Master'). */
async function bomList(app: App): Promise<void> {
  await stockMenu(app, 'Bill of Materials', 'Material Master');
  await app.waitText('Material Master');
  await app.sleep(2);
}

/** Raw Materials Consumed grid (#rmcproduct) row `row`: item (Space opens the picker) and quantity (bom_master.py). */
async function rawRow(app: App, row: number, item: string, qty: number): Promise<void> {
  const cell = (c: string) => `xpath=(//*[@id="rmcproduct"]//div[@row-index="${row}"]//div[@col-id="${c}"])[1]`;
  if (!(await visible(app, `#txt-itemLinkID-${row}`))) await app.click(cell('itemLinkID'), { note: `Raw row ${row + 1}: item cell` });
  await app.press('Space', { target: `#txt-itemLinkID-${row}`, note: 'Open the raw material list' });
  await app.sleep(2);
  await pickInWindow(app, item);
  await app.click(cell('quantity'), { note: `Raw row ${row + 1}: Qty cell` });
  const q = `xpath=(//*[@id="rmcproduct"]//div[@row-index="${row}"]//div[@col-id="quantity"]//input)[1]`;
  await app.fill(q, qty, { note: `${item} quantity ${qty}` });
  await app.press('Enter', { target: q });
  await app.sleep(1.5);
}

/** Material Master > Create/F2: BOM Name, Item to Produce, Qty (Enter), raw rows, Save. Returns the toasts. */
async function createBom(app: App, bom: Bom): Promise<string> {
  await bomList(app);
  await app.click('xpath=//button[contains(normalize-space(),"Create/F2")]', { note: 'Create/F2' });
  await app.sleep(3);
  await app.fill('#txtbomname', bom.name, { note: `BOM Name ${bom.name}` });
  await app.click('#txtitemname', { note: 'Item to Produce: the item window opens' });
  await app.sleep(2);
  await pickInWindow(app, bom.fg);
  await app.assertValue('#txtitemname', bom.fg, { note: `Item to Produce = ${bom.fg}` });
  await app.fill('#txtqty', bom.qty, { note: `Qty ${bom.qty}` });
  await app.press('Enter', { target: '#txtqty' });
  await app.sleep(1.5);
  for (const [i, [item, q]] of bom.raws.entries()) await rawRow(app, i, item, q);
  const toasts = os.watchToasts(app);
  await app.click('xpath=//button[normalize-space()="Save"]', { note: 'Save' });
  await app.sleep(3);
  return toasts();
}

/** A BOM the case needs as its precondition (TC_MFG_002): saved, back on the list, listed. */
async function bomReady(app: App, bom: Bom): Promise<void> {
  const said = await createBom(app, bom);
  halt(app);
  expect(said, `BOM ${bom.name} saved: 'Record saved successfully.'`).toMatch(/Record saved successfully/i);
  await bomList(app);
  await app.assertVisible(`xpath=${BOM_ROW(bom.name)}`, { note: `${bom.name} is in the Material Master list` });
}

/** Material Master list: Delete on the BOM's row -> Yes. `opt`: every step optional (clean-up). Returns toasts + windows. */
async function deleteBom(app: App, name: string, opt = false): Promise<string> {
  await bomList(app);
  const toasts = os.watchToasts(app);
  await app.click(rowButton(BOM_ROW(name), 'Delete'), { optional: opt, note: `Delete on ${name}` });
  await app.sleep(1.5);
  const ask = await windowsText(app);
  await app.click(`${MODAL} #btnYes >> visible=true`, { optional: true, insideModal: true, note: 'Yes (when asked)' });
  await app.sleep(3);
  return `${ask} || ${await toasts()} || ${await windowsText(app)}`;
}

/** Create/F2 on a Bill of Materials / Conversion voucher list; the party window: Production Department; Date: keep
 *  today and Enter. */
async function newVoucher(app: App, group: 'Bill of Materials' | 'Conversion', entry: string): Promise<void> {
  await stockMenu(app, group, entry);
  await app.press('F2', { note: 'Create/F2' });
  await app.sleep(3);
  await pickInWindow(app, PROD);
  await app.assertValue('input[id^="txtbillDate"] >> visible=true', '{today}', { note: "Date is today's date" });
  await app.press('Enter', { target: 'input[id^="txtbillDate"] >> visible=true', note: 'Date: Enter' });
  await app.sleep(2);
  await pur.closePendingWindow(app);
}

/** Item grid line `row`: Product `item` (Select Item, lib/purchaseSteps.pickItemAt); quantity + Enter when given. */
async function line(app: App, row: number, item: string, qty?: number): Promise<void> {
  if (!(await visible(app, `#txt-itemLinkID-${row}`)) && !(await visible(app, `xpath=//${MODAL}[contains(.,"Select Item")]`))) {
    await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="itemLinkID"])[1]`, { note: `Line ${row + 1}: Product cell` });
    await app.sleep(1.5);
  }
  await pur.pickItemAt(app, row, item);
  if (qty !== undefined) await pur.cellAt(app, row, 'quantity', qty);
}

/** The number of the open voucher (Invoice No. / Bill No. box); typed when the box is empty, so the list finds it. */
async function voucherNo(app: App, fallback: string): Promise<string> {
  const box = 'xpath=(//input[starts-with(@id,"txtentryNo") or @formcontrolname="entryNo"])[1]';
  const v = (await app.readValue(box, 'voucherNo', { note: 'Voucher number' })).trim();
  if (v) return v;
  const no = fallback.slice(0, 16);
  await app.fill(box, no, { note: `Voucher number ${no}` });
  return no;
}

/** Save the open voucher: Save until a success toast; a 'Stock Update' / 'Less Stock' window is read and OK'd, another
 *  window's Save / OK is clicked. Returns { said: the toasts, windows: the windows' text }. */
async function saveVoucher(app: App): Promise<{ said: string; windows: string }> {
  const toasts = os.watchToasts(app);
  let windows = '';
  await app.click('button[id^="btnSave"] >> visible=true', { note: 'Save' });
  await app.sleep(2.5);
  for (let i = 0; i < 4 && !app.failed; i++) {
    if (/success/i.test(await toasts())) break;
    const t = await windowsText(app);
    if (/Select Party/i.test(t)) break;
    if (/Stock Update|Less Stock/i.test(t)) {
      windows += `${t} `;
      await app.click(`xpath=(//${MODAL}[contains(.,"Stock Update") or contains(.,"Less Stock")])[last()]//button[normalize-space()="OK" or normalize-space()="Ok"]`, { insideModal: true, note: 'Stock Update window: OK' });
    } else if (t) {
      windows += `${t} `;
      await app.click(`xpath=(//${MODAL})[last()]//button[normalize-space()="Save" or normalize-space()="OK" or normalize-space()="Ok"]`, { optional: true, insideModal: true, note: 'Window: Save / OK (when shown)' });
    } else {
      await pur.enterOnBillValue(app);
      await app.click('button[id^="btnSave"] >> visible=true', { optional: true, note: 'Save again (focus walked to Bill Value)' });
    }
    await app.sleep(2.5);
  }
  return { said: await toasts(), windows };
}

/** Raw Materials Consumed window: the Qty of `item` (col-id quantity); the whole row is logged (Item Name, Qty, Cost). */
async function rawQty(app: App, item: string): Promise<number> {
  const rowText = await app.page.locator(`xpath=${RAW_WIN}//div[@role="row"][.//div[normalize-space()="${item}"]]`).allInnerTexts().catch(() => []);
  await app.note(`Raw Materials Consumed row ${item}: ${rowText.join(' ').replace(/\s+/g, ' ')}`);
  return os.num(await app.readValue(cellOf(RAW_WIN, item, 'quantity'), 'rawQty', { note: `Qty of ${item}` }));
}

/** The receive line's quantity Enter opened the Raw Materials Consumed window. */
async function rawWindow(app: App): Promise<void> {
  await app.waitText('Raw Materials Consumed');
  await app.assertVisible(`xpath=${RAW_WIN}`, { note: "'Raw Materials Consumed' window" });
  await app.sleep(2);
}

const RAW_OK = `xpath=${RAW_WIN}//button[normalize-space()="Ok" or normalize-space()="OK"]`;

/** OK of a message window that shows `text`. */
async function okMessage(app: App, text: string): Promise<void> {
  await app.click(`xpath=(//${MODAL}[contains(.,"${text}")][not(contains(.,"Raw Materials Consumed"))])[last()]//button[@id="btnYes" or normalize-space()="OK" or normalize-space()="Ok"]`,
    { insideModal: true, optional: true, note: `Message '${text}': OK (when it is a window)` });
  await app.sleep(1);
}

/** Voucher list of `group` > `entry`: the row of voucher `no` is there. */
async function voucherList(app: App, group: 'Bill of Materials' | 'Conversion', entry: string, no: string, opt = false): Promise<void> {
  await stockMenu(app, group, entry);
  await app.sleep(2);
  await app.assertVisible(`xpath=${pur.listRow(no)}`, { optional: opt, note: `${entry} ${no} is in the list` });
}

/** Voucher list: the row's three dots -> Delete -> Yes (as lib/purchaseSteps.deleteListRow). `opt`: clean-up. Returns toasts. */
async function deleteVoucher(app: App, group: 'Bill of Materials' | 'Conversion', entry: string, no: string, opt = false): Promise<string> {
  await pur.leaveBill(app);
  await voucherList(app, group, entry, no, opt);
  const toasts = os.watchToasts(app);
  await app.click(`xpath=${pur.listRow(no)}//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]`, { optional: opt, note: 'Row menu (three dots)' });
  await app.sleep(1.5);
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//a[normalize-space()="Delete"]', { optional: opt, insideModal: true, note: 'Delete' });
  await app.sleep(1.5);
  await app.click(`${MODAL} #btnYes >> visible=true`, { optional: opt, insideModal: true, note: 'Yes, delete' });
  await app.sleep(3);
  const said = await toasts();
  await os.home(app);
  return said;
}

/** Voucher list: the edit icon of `no` (voucher_checks.py: button.mksBtn.edit); F3 Modify when it opens read-only. */
async function openVoucher(app: App, group: 'Bill of Materials' | 'Conversion', entry: string, no: string): Promise<void> {
  await voucherList(app, group, entry, no);
  await app.click(`xpath=${pur.listRow(no)}//button[contains(@class,"edit") or starts-with(@id,"Grideditbtn")]`, { note: `Edit ${no}` });
  await app.sleep(4);
  if (await visible(app, 'xpath=//button[contains(normalize-space(),"Modify")]')) await app.press('F3', { note: 'F3 Modify (opened read-only)' });
  await app.sleep(2);
}

/** A Material Issue to Production Department of `lines` [item, qty]; returns its number. */
async function issueReady(app: App, lines: [string, number][], tag: string): Promise<string> {
  await newVoucher(app, 'Bill of Materials', 'Material Issue');
  for (const [i, [item, q]] of lines.entries()) await line(app, i, item, q);
  const no = await voucherNo(app, os.freshName(`QA-I${tag}`));
  const r = await saveVoucher(app);
  halt(app);
  expect(r.said, `Material Issue ${no} saved`).toMatch(/saved successfully/i);
  await pur.leaveBill(app);
  return no;
}

/** A Material Receive of `qty` of `fg` (window OK, rate `rate`, Save); returns its number. */
async function receiveReady(app: App, fg: string, qty: number, rate: number, tag: string): Promise<string> {
  await newVoucher(app, 'Bill of Materials', 'Material Received');
  await line(app, 0, fg, qty);
  await rawWindow(app);
  await app.click(RAW_OK, { insideModal: true, note: 'Raw Materials Consumed: Ok' });
  await app.sleep(2);
  await pur.cellAt(app, 0, 'salePurchaseRate', rate);
  const no = await voucherNo(app, os.freshName(`QA-R${tag}`));
  const r = await saveVoucher(app);
  halt(app);
  expect(r.said, `Material Receive ${no} saved: ' Saved successfully!'`).toMatch(/Saved successfully!/i);
  await pur.leaveBill(app);
  return no;
}

test('Edit a used BOM: delete a raw row; edit an unused BOM: change raw qty and Save → unused BOM opens with RM_A 2, RM_B 1 (MBC-16368) → RM_A 3, Update → "Record updated successfully." → used BOM: delete raw row RM_B → "Bill of Material Already Used", the row stays',
  { tag: ['@TC_MFG_025', '@p2', '@manufacturing', '@bom'] }, async ({ app }) => {
  app.meta({ id: 'TC_MFG_025', createsData: true });
  const RM_A = os.freshName('QA_RM_A_025');
  const RM_B = os.freshName('QA_RM_B_025');
  const FG = os.freshName('QA_FG_025');
  const FGU = os.freshName('QA_FGU_025');
  const BOM: Bom = { name: os.freshName('QA BOM 025'), fg: FG, qty: 1, raws: [[RM_A, 2], [RM_B, 1]] };
  const USED: Bom = { name: os.freshName('QA BOM USED 025'), fg: FGU, qty: 1, raws: [[RM_A, 2], [RM_B, 1]] };
  const raw = (row: number, col: string) => `xpath=(//*[@id="rmcproduct"]//div[@role="row"][@row-index="${row}"]//div[@col-id="${col}"])[1]`;
  let issueNo = '';
  let receiveNo = '';
  let said = async () => '';

  try {
    await test.step('Preconditions: QA Garment; Bill Of Material(BOM) = Yes; items QA_RM_A (opening 100, Rate A 150), QA_RM_B (opening 50), finished items; "QA BOM USED <run>" with a Material Receive saved against it, and "QA BOM <run>" with none', async () => {
      await app.useCompany(CO);
      await app.setSetting(`${BOM_SWITCH} = Yes`);
      await createItem(app, { name: RM_A, rate: 150, opening: 100 });
      await createItem(app, { name: RM_B, rate: 80, opening: 50 });
      await createItem(app, { name: FG, rate: 400 });
      await createItem(app, { name: FGU, rate: 400 });
      await bomReady(app, USED);
      await bomReady(app, BOM);
      issueNo = await issueReady(app, [[RM_A, 2], [RM_B, 1]], '025');
      receiveNo = await receiveReady(app, FGU, 1, 400, '025');
    });

    await test.step('1. Open Stock Management > Bill of Materials > Material Master (list heading "Material Master")', async () => {
      await bomList(app);
    });

    await test.step('2. Click Edit on "QA BOM <run>" (unused); "Update Material Master" opens', async () => {
      await app.click(rowButton(BOM_ROW(BOM.name), 'Edit'), { note: `Edit on ${BOM.name}` });
      await app.waitText('Update Material Master');
      await app.sleep(2);
    });

    await test.step('3. Look at the Raw Materials Consumed grid', async () => {
      const a = await app.readValue(raw(0, 'itemLinkID'), 'raw0', { note: 'raw row 1 item' });
      const aq = await app.readValue(raw(0, 'quantity'), 'raw0q', { note: 'raw row 1 qty' });
      const b = await app.readValue(raw(1, 'itemLinkID'), 'raw1', { note: 'raw row 2 item' });
      const bq = await app.readValue(raw(1, 'quantity'), 'raw1q', { note: 'raw row 2 qty' });
      halt(app);
      // MBC-16368: the saved raw rows are filled in, not an empty grid
      expect(a.trim(), 'raw row 1 is QA_RM_A').toBe(RM_A);
      expect(os.num(aq), 'QA_RM_A 2').toBe(2);
      expect(b.trim(), 'raw row 2 is QA_RM_B').toBe(RM_B);
      expect(os.num(bq), 'QA_RM_B 1').toBe(1);
    });

    await test.step('4. Change QA_RM_A Quantity from 2 to 3, Enter', async () => {
      await app.click(raw(0, 'quantity'), { note: 'QA_RM_A Qty cell' });
      const q = 'xpath=(//*[@id="rmcproduct"]//div[@row-index="0"]//div[@col-id="quantity"]//input)[1]';
      await app.fill(q, 3, { note: 'QA_RM_A quantity 3' });
      await app.press('Enter', { target: q });
      await app.sleep(1.5);
    });

    await test.step('5. Click Update', async () => {
      said = os.watchToasts(app);
      await app.click('xpath=//button[normalize-space()="Update" or contains(normalize-space(),"Update")]', { note: 'Update' });
      await app.sleep(3);
      halt(app);
      const text = `${await said()} || ${await windowsText(app)}`;
      await app.note(`Messages: ${text}`);
      expect(text, 'Update gives "Record updated successfully."').toMatch(/Record updated successfully\./i);
    });

    await test.step('6. Click Edit on "QA BOM USED <run>"', async () => {
      await bomList(app);
      await app.click(rowButton(BOM_ROW(USED.name), 'Edit'), { note: `Edit on ${USED.name}` });
      await app.waitText('Update Material Master');
      await app.sleep(2);
      await app.assertVisible(raw(1, 'itemLinkID'), { note: 'raw row 2 (QA_RM_B) is shown' });
    });

    await test.step('7. Click Delete on its raw row QA_RM_B', async () => {
      said = os.watchToasts(app);
      await app.click(rowButton(`//*[@id="rmcproduct"]//div[@role="row"][@row-index="1"]`, 'Delete'), { note: 'Delete on raw row QA_RM_B' });
      await app.sleep(2);
    });

    await test.step('8. Read the message, then Esc without saving', async () => {
      halt(app);
      const text = `${await said()} || ${await windowsText(app)}`;
      await app.note(`Messages: ${text}`);
      expect(text, 'Used BOM: deleting a raw row gives "Bill of Material Already Used"').toMatch(/Bill of Material Already Used/i);
      await okMessage(app, 'Already Used');
      const b = await app.readValue(raw(1, 'itemLinkID'), 'raw1after', { note: 'raw row 2 after the refusal' });
      halt(app);
      expect(b.trim(), 'the row QA_RM_B stays').toBe(RM_B);
      await closeForm(app);
    });
  } finally {
    await app.cleanup(async () => {
      await closeForm(app);
      if (receiveNo) await deleteVoucher(app, 'Bill of Materials', 'Material Received', receiveNo, true);
      if (issueNo) await deleteVoucher(app, 'Bill of Materials', 'Material Issue', issueNo, true);
      await deleteBom(app, USED.name, true);
      await deleteBom(app, BOM.name, true);
      await deleteItem(app, FG);
      await deleteItem(app, FGU);
      await os.home(app);
    });
  }
});
