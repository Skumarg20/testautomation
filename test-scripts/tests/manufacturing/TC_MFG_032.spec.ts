// TC_MFG_032: Same day: purchase BIG +10 at time T1, then One to Many at T2 > T1   (P2)
// Source: test-cases/library/manufacturing.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Garment (sheet). Control Room "One To Many & Many To One required?" = Yes for the test (app.setSetting;
// the fixture puts the original value back).
// Test data the script makes itself (fresh names per run): QA_BIG_032_<time> (Conversion 1, opening 80, Rate A 100),
// QA_S1_032_<time> (Conversion 1, opening 5), QA_S5_032_<time> (Conversion 5, opening 5); supplier QA_Supplier_Reg
// (created by lib/testData.pickOrCreateSupplier when missing); purchase bill QA-MFG032-<time> of QA_BIG 10 at rate 60.
// Derived: running balance 80 -> 90 (purchase +10) -> 60 (One to Many: 5 x 1 + 5 x 5 = 30 out), never negative.
// "A few minutes later": the script waits 65 s between the two saves, so T2 is in a later minute than T1.
// Purchase window: lib/purchaseSteps (live in other companies; UNVERIFIED on QA Garment for a plain item, sheet note).
// Item Ledger as TC_MFG_031 (item_ledger.py; balance column matched by "balance" in its col-id) - not seen live. The
// purchase line is found by its invoice number, the OM line by its bill number.
// Clean-up: the One to Many bill and the purchase bill are deleted.
// Data left behind: QA_BIG / QA_S1 / QA_S5 (opening stock cannot be deleted); QA_Supplier_Reg if it was created.
// Destructive: creates items, a purchase bill and a conversion bill (both deleted) in QA Garment.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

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

test('Same day: purchase BIG +10 at time T1, then One to Many at T2 > T1 → Item Ledger of QA_BIG lists the purchase before the OM bill → running balance 80 -> 90 -> 60, never negative (MB-034805)',
  { tag: ['@TC_MFG_032', '@p2', '@manufacturing', '@conversion'] }, async ({ app }) => {
  app.meta({ id: 'TC_MFG_032', createsData: true });
  const BIG = os.freshName('QA_BIG_032');
  const S1 = os.freshName('QA_S1_032');
  const S5 = os.freshName('QA_S5_032');
  const SUPPLIER = 'QA_Supplier_Reg';
  const INV = os.freshName('QA-MFG032').slice(0, 16);
  const OPEN = 80;
  const BOUGHT = 10;
  const OUT = 5 * 1 + 5 * 5;
  let purchased = false;
  let billNo = '';
  let lines: { text: string; balance: string }[] = [];

  try {
    await test.step('Preconditions: QA Garment; "One To Many & Many To One required?" = Yes; items QA_BIG Conversion 1 opening 80; QA_S1 Conversion 1 and QA_S5 Conversion 5, opening 5 each; Production Department; a supplier ledger QA_Supplier_Reg', async () => {
      await app.useCompany(CO);
      await app.setSetting(`${CONV_SWITCH} = Yes`);
      await createItem(app, { name: BIG, rate: 100, conversion: 1, opening: OPEN });
      await createItem(app, { name: S1, rate: 30, conversion: 1, opening: 5 });
      await createItem(app, { name: S5, rate: 120, conversion: 5, opening: 5 });
    });

    await test.step('1. Open Purchase > Bill, F2; party QA_Supplier_Reg; item QA_BIG Quantity 10; Save (time T1)', async () => {
      const toasts = os.watchToasts(app);
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await pur.billHeader(app, INV);
      await pur.itemLine(app, 0, BIG, BOUGHT, 0, 60);
      await pur.savePurchaseBill(app);
      purchased = true;   // the clean-up looks for the bill even when the checks below fail
      halt(app);
      const said = await toasts();
      await app.note(`Purchase ${INV} at T1 = ${new Date().toISOString()}: ${said}`);
      expect(said, `purchase ${INV} saved`).toMatch(/saved successfully/i);
      await pur.leaveBill(app);
    });

    await test.step('2. A few minutes later open Stock Management > Conversion > One to many, F2', async () => {
      await app.sleep(65);
      await newVoucher(app, 'Conversion', 'One to many');
    });

    await test.step('3. Production Department, QA_BIG, add QA_S1 x 5 and QA_S5 x 5, Save, OK (time T2 > T1)', async () => {
      await line(app, 0, BIG);
      await line(app, 1, S1, 5);
      await line(app, 2, S5, 5);
      billNo = await voucherNo(app, os.freshName('QA-OM032'));
      const r = await saveVoucher(app);
      halt(app);
      await app.note(`One to Many ${billNo} at T2 = ${new Date().toISOString()}; Stock Update window: ${r.windows}`);
      expect(r.said, 'One to Many saved').toMatch(/Saved successfully!/i);
      await pur.leaveBill(app);
    });

    await test.step('4. Open the Item Ledger (Item Register) of QA_BIG for today', async () => {
      await os.home(app);
      await app.goto('/item-master/report/itemledger', { note: 'Item Ledger' });
      await app.sleep(3);
      await app.fill('xpath=(//input[@type="search" or @placeholder="Search" or @placeholder="Search here.."])[1]', BIG, { note: `Search ${BIG}` });
      await app.sleep(2.5);
      await app.click(`xpath=(//div[@role="row"]//div[normalize-space()="${BIG}"])[1]`, { note: `Row ${BIG}` });
      await app.press('Enter', { note: 'Enter opens the item register' });
      await app.sleep(4);
      halt(app);
      lines = await app.page.locator('.ag-center-cols-container .ag-row').evaluateAll((rows) => rows.map((r) => ({
        text: ((r as HTMLElement).innerText || '').replace(/\s+/g, ' '),
        balance: (((r.querySelector('[col-id*="balance" i]') as HTMLElement | null)?.innerText) || '').trim(),
      })));
      await app.note(`Item Ledger of ${BIG}: ${lines.map((l) => `${l.text} [bal ${l.balance}]`).join(' || ')}`);
    });

    await test.step('5. Read the order of the lines and the running Balance column', async () => {
      const p = lines.findIndex((l) => l.text.includes(INV));
      const o = lines.findIndex((l) => l.text.includes(billNo));
      expect(p, `the purchase ${INV} is in the register`).toBeGreaterThanOrEqual(0);
      expect(o, `the OM bill ${billNo} is in the register`).toBeGreaterThanOrEqual(0);
      expect(p, 'The purchase line is listed before the OM bill line').toBeLessThan(o);
      expect(lines.every((l) => l.balance !== ''), 'every line has a running Balance').toBe(true);
      expect(os.num(lines[p].balance), `running balance after the purchase: ${OPEN} + ${BOUGHT}`).toBe(OPEN + BOUGHT);
      expect(os.num(lines[o].balance), `running balance after the One to Many: ${OPEN + BOUGHT} - ${OUT}`).toBe(OPEN + BOUGHT - OUT);
      expect(lines.filter((l) => os.num(l.balance) < 0).map((l) => l.text), 'the running balance is never negative (MB-034805)').toEqual([]);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      if (billNo) await deleteVoucher(app, 'Conversion', 'One to many', billNo, true);
      if (purchased) await pur.deleteBill(app, INV);
      await os.home(app);
    });
  }
});
