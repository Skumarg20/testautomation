// TC_CHEM_135: Salt-wise item search in the sale bill offers substitutes with stock   (P1)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run). Keys from its recording: F8 ('Salt', #btnSalt) and F7 ('Substitute',
// #btnSubstitute) in Select Item; input#searchItems.
// Test data the script makes itself: a NEW debtor (QA_Party_CHEM_135_<time>).
// Data note: the salt QA_SALT_PARA and its items QA_PARA_500_A (stock 0) / QA_PARA_500_B (stock 20) need the Salt master
// and the item's Salt field, whose screens are not recorded; they must exist (BLOCKED as missing data otherwise).
// QUESTION: how a script can create a Salt and link it in Create Item (no recording, no selector).
// Not destructive for bills: nothing is saved (the bill is closed without saving); a party ledger is created.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as bc from '../../lib/barcodeSteps';
import * as cr from '../../lib/controlRoom';
import { pickOrCreateSupplier } from '../../lib/testData';

// ------------------------------------------------------------------------------------------------ local helpers
// Sale bill of the chemist / pharma QA companies. Selectors from the recorded YAML steps of TC_CHEM_109/112/119/120
// (bill Date box, Select Item, batch window 'Closing Qty.', grid col-ids) and the live-verified lib helpers
// (outstandingSteps: home / pickParty / createParty / saveBill / deleteBill; testData: Create Item and buyBatch).
const CHEMIST = 'QA Chemist';
const PHARMA = 'QA Pharma Distribution';
const SUPPLIER = 'QA_Supplier';
const pause = (app: App, ms: number) => app.page.waitForTimeout(ms);
void CHEMIST; void PHARMA; void expect;

/** Is `text` on the screen within `ms`? */
async function waitSeen(app: App, text: string, ms: number): Promise<boolean> {
  if (app.failed) return false;
  for (let t = 0; t < ms; t += 250) {
    if (await os.seen(app, text)) return true;
    await pause(app, 250);
  }
  return os.seen(app, text);
}

const cellX = (row: number, col: string) => `xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`;

/** Text of a cell of the bill grid (the editor's value while the cell is edited). Tries the col-ids in order. */
async function cellText(app: App, row: number, ...cols: string[]): Promise<string> {
  bc.guard(app);
  for (const col of cols) {
    const loc = app.page.locator(cellX(row, col));
    if (!(await loc.count())) continue;
    await app.assertVisible(cellX(row, col), { optional: true, note: `Show column ${col} of line ${row + 1}` });
    const v = await loc.evaluate((e) => {
      const i = e.querySelector('input') as HTMLInputElement | null;
      return (i ? i.value : (e as HTMLElement).innerText) || '';
    }).catch(() => '');
    await app.note(`Line ${row + 1} ${col} = ${JSON.stringify(String(v).trim())}`);
    return String(v).trim();
  }
  await app.note(`Line ${row + 1}: none of the columns ${cols.join(', ')} found`);
  return '';
}
const cellNum = async (app: App, row: number, ...cols: string[]) => os.num(await cellText(app, row, ...cols));
// QUESTION: col-id of the M.R.P. column of the sale grid is not in any recording; 'mrp' / 'MRP' / 'Mrp' are tried
const mrpOf = (app: App, row: number) => cellNum(app, row, 'mrp', 'MRP', 'Mrp');
const rateOf = (app: App, row: number) => cellNum(app, row, 'salePurchaseRate');
const amountOf = (app: App, row: number) => cellNum(app, row, 'DisplayAmount');

/** Sale > Bill > Create (Alt+N). Chemist: the Date box waits for Enter (Cash Account fills in); others open Select Party. */
async function newBill(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+n', { note: 'Sale > Bill > Create (Alt+N)' });
  await app.waitText('Bill No.');
  await app.sleep(2);
  if (!(await waitSeen(app, 'Select Party', 3000))) {
    await app.click('xpath=//input[contains(@class,"mydate")]', { optional: true, note: 'Bill Date (also closes Set Transaction Preferences)' });
    await app.press('Enter', { note: "Bill Date: keep today's date" });
    await app.sleep(3);
  }
}

/** Party of the open bill: picked (or created as a new Bill-By-Bill debtor) in Select Party; the party's open
 *  order / challan windows are closed (a direct bill). */
async function billParty(app: App, party: string, opts: { create?: boolean; keepWindows?: boolean } = {}): Promise<void> {
  if (!(await waitSeen(app, 'Select Party', 1500))) {
    await app.click('[formcontrolname="ledgerName"]', { note: 'Party box' });
    await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Space opens Select Party' });
    await app.waitText('Select Party');
    await app.sleep(1);
  }
  if (opts.create) await os.createParty(app, party); else await os.pickParty(app, party);
  if (!opts.keepWindows) await pur.closePendingWindow(app);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
}

/** Cash Account on the open bill (already there in a chemist company; picked from Select Party otherwise). */
async function cashParty(app: App): Promise<void> {
  if (await waitSeen(app, 'Select Party', 1500)) await os.pickParty(app, 'Cash Account');
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account', { note: 'Party is Cash Account' });
}

/** Line `row`: item from Select Item, batch `batch` from the batch window (first batch when not given), quantity. */
async function addLine(app: App, row: number, item: string, qty: number, batch?: string): Promise<void> {
  if (!(await waitSeen(app, 'Select Item', 1500))) {
    await app.click(cellX(row, 'itemLinkID'), { note: `Product cell of line ${row + 1}` });
    await app.press('Space', { target: `#txt-itemLinkID-${row}`, optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
    if (!(await waitSeen(app, 'Select Item', 3000))) await app.press('Enter', { note: 'Enter on the Product cell opens Select Item' });
    await app.waitText('Select Item');
  }
  await app.sleep(1);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(2.5);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  if (await waitSeen(app, 'Closing Qty.', 6000)) {
    if (batch) {
      await app.click(`xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="batchName" and normalize-space()="${batch}"]`, { insideModal: true, note: `Batch ${batch}` });
      await app.sleep(1);
    }
    await app.press('Enter', { note: batch ? `Take batch ${batch}` : 'Take the first batch' });
    await app.sleep(2);
  }
  if (batch) await app.assertVisible(`xpath=(//div[@row-index="${row}"]//div[@col-id="batchLinkID" and contains(.,"${batch}")])[1]`, { note: `Line ${row + 1}: batch ${batch}` });
  await pur.cellAt(app, row, 'quantity', qty);
  await app.sleep(1.5);
}

/** Type `rate` in the Rate cell of line `row` (Enter). */
async function typeRate(app: App, row: number, rate: number): Promise<void> {
  if (!(await app.page.locator(`#txt-salePurchaseRate-${row}:visible`).count())) {
    await app.click(cellX(row, 'salePurchaseRate'), { note: `Rate cell of line ${row + 1}` });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: `#txt-salePurchaseRate-${row}` });
  for (const ch of String(rate)) await app.press(ch, { target: `#txt-salePurchaseRate-${row}`, note: `Rate ${rate}` });
  await app.press('Enter', { target: `#txt-salePurchaseRate-${row}` });
  await app.sleep(2);
}

/** Save the open bill (F10, Mode Of Payment SAVE); returns its Bill No. Ends on the dashboard. */
async function saveBill(app: App): Promise<string> {
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  await os.saveBill(app);
  return no;
}

/** Clean-up: delete a bill this test saved (Sale > Bill list, row menu, Delete, Yes). */
async function dropBill(app: App, no: string): Promise<void> {
  if (!no) return;
  await app.cleanup(async () => {
    await os.deleteBill(app, no);
    await os.home(app);
  });
}

/** Item List > Create Item (fields as testData.ensureItem, live 15-Dec-2026): Unit PCS, first HSN, a tax category,
 *  Company Others; M.R.P. / Rate A of the item master when given; no opening stock. */
async function createItem(app: App, item: string, master: { mrp?: number; rateA?: number } = {}): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.note(`TEST DATA: creating item ${item}`);
  await app.press('F2', { note: 'Create Item' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if ((await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', item.slice(0, 20), { note: 'Item Code' });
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
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
  if (master.mrp !== undefined) await app.fill('#txtmrp', master.mrp, { note: `Item master M.R.P. ${master.mrp}` });
  if (master.rateA !== undefined) await app.fill('#txtratea', master.rateA, { note: `Item master Rate A ${master.rateA}` });
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
}

/** Stock of batch `batch` of `item` (M.R.P. / Rate A of the batch) bought with one purchase bill (testData.buyBatch
 *  with this batch's own rates). */
async function buyBatch(app: App, o: { item: string; batch: string; mrp: number; rateA: number; qty?: number }): Promise<void> {
  if (app.failed) return;
  await app.note(`TEST DATA: buying ${o.qty ?? 20} of ${o.item} batch ${o.batch} (M.R.P. ${o.mrp}, Rate A ${o.rateA})`);
  await pur.newPurchaseBill(app);
  await pickOrCreateSupplier(app, SUPPLIER);
  await pur.billHeader(app, `Q${o.batch}`.slice(0, 16));
  const ready = async () => await app.page.locator('#txt-itemLinkID-0').first().isVisible().catch(() => false)
    || await app.page.getByText('Select Item').first().isVisible().catch(() => false);
  if (!(await ready()) && !app.failed) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Line 1: Product cell' });
    await app.sleep(1.5);
    if (!(await ready())) { await app.press('Enter', { note: 'Enter on the Product cell' }); await app.sleep(1.5); }
  }
  await pur.pickItem(app, o.item);
  await pur.newBatch(app, o.batch);
  await pur.expiry(app, '1228', 'Enter');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok"]', { optional: true, insideModal: true, note: 'Alert: OK (when shown)' });
  await pur.cell(app, 'quantity', o.qty ?? 20);
  await pur.cell(app, 'free', 0);
  await pur.cell(app, 'salePurchaseRate', Math.min(50, o.rateA));
  await app.click(['#dont', 'Sto', 're'].join(''), { optional: true, insideModal: true, note: 'Update Change Rate popup: keep (when asked)' });
  await app.press('Enter', { target: '#txt-discount1-0', optional: true, note: 'No item disc.' });
  if (await app.page.getByText('Batch Details').first().isVisible().catch(() => false)) {
    await app.fill('#txtmrp', o.mrp, { insideModal: true, note: `Batch M.R.P. ${o.mrp}` });
    await app.fill('#txtratea', o.rateA, { insideModal: true, note: `Batch Rate A ${o.rateA}` });
    for (let i = 0; i < 6; i++) await app.press('Enter', { optional: true, ifText: 'Batch Details', note: 'Close the batch window' });
  }
  await app.sleep(1.5);
  await pur.savePurchaseBill(app);
  await pur.leaveBill(app);
}

/** A new batch item for this test: item master rates (optional) and its batches bought into stock. */
async function batchItem(app: App, item: string, batches: { batch: string; mrp: number; rateA: number }[], master: { mrp?: number; rateA?: number } = {}): Promise<void> {
  await createItem(app, item, master);
  for (const b of batches) await buyBatch(app, { item, ...b });
  await os.home(app);
}

/** A new Bill-By-Bill debtor for this test, made from Select Party of a sale bill that is then left unsaved. */
async function newDebtor(app: App, party: string): Promise<void> {
  await newBill(app);
  await billParty(app, party, { create: true });
  await os.home(app);
}

/** Current value of a Control Room setting (the derivations of the expected rate use it). */
async function crValue(app: App, label: string): Promise<string> {
  bc.guard(app);
  const v = (await cr.readSetting(app.page, label)).value;
  await app.note(`Control Room ${label} = ${v}`);
  return String(v).trim();
}

/** Rate a sale line gets from the batch / item rates under the company's Default Billing Rate. */
function billingRate(dbr: string, r: { mrp: number; rateA: number }): number | null {
  if (/^m\.?r\.?p/i.test(dbr)) return r.mrp;
  if (/^a-?rate/i.test(dbr)) return r.rateA;
  return null;
}

/** A setting of the Sale Bill Setting panel (gear icon of an open bill): its shown value. */
const PANEL_SELECT = (label: string) => `xpath=//*[normalize-space(text())="${label}"]/ancestor::*[.//select][1]//select`;
async function panelValue(app: App, label: string): Promise<string> {
  bc.guard(app);
  await app.click('#aControlRoomSetting', { note: 'Sale Bill Setting (gear icon)' });
  await app.waitText('Sale Bill Setting');
  const sel = app.page.locator(PANEL_SELECT(label)).first();
  if (!(await sel.isVisible().catch(() => false))) await app.clickText('Advance Setting', { optional: true });
  await sel.waitFor({ state: 'visible', timeout: 8000 });
  const v = await sel.evaluate((e) => { const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim(); });
  await app.note(`Sale Bill Setting ${label} = ${v}`);
  await app.press('Escape', { note: 'Close the settings panel' });
  await app.sleep(2);
  return v;
}

/** Set a Sale Bill Setting panel value on a new empty bill, then leave the bill. */
async function panelSet(app: App, label: string, want: string): Promise<void> {
  await newBill(app);
  await app.formSetting(`${label} = ${want}`);
  await os.home(app);
}

/** M.R. of the open document from 'Select MR' (Space on the M.R. field). The MR master screen is not known, so a
 *  missing MR blocks the test as missing data. */
async function pickMr(app: App, mr: string): Promise<void> {
  await app.click('[formcontrolname="mrName"]', { note: 'M.R. field' });
  await app.press('Space', { target: '[formcontrolname="mrName"]', note: 'Space opens Select MR' });
  await app.waitText('Select MR');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox" or starts-with(@placeholder,"Search")]', mr, { insideModal: true, optional: true, note: `Search ${mr}` });
  await app.sleep(2);
  const row = `xpath=//ngb-modal-window//div[@col-id][normalize-space()="${mr}"]`;
  if (!app.failed) bc.needData((await app.page.locator(row).count()) > 0, `M.R. ${mr} (Select MR list)`);
  await app.click(row, { insideModal: true, note: `M.R. ${mr}` });
  await app.press('Enter', { optional: true, ifText: 'Select MR' });
  await app.sleep(2);
}

/** Ledger master: the party's M.R. (Modify Party > Others > M.R. + Add Details, as recorded in the old TC_CHEM_090). */
async function partyMr(app: App, party: string, mr: string): Promise<void> {
  await pur.openLedgerList(app, party);
  await app.click(`xpath=//div[contains(@class,"ag-row")]//div[normalize-space()="${party}"]`, { note: `Ledger ${party}` });
  await app.press('F3', { note: 'Modify the party' });
  await app.waitText('Modify Party');
  await app.sleep(3);
  await app.clickText('Others', { note: 'Others tab' });
  await app.sleep(2);
  await app.click('#btnMr', { note: 'M.R. + Add Details' });
  await app.waitText('MRmaster');
  await app.press('Control+A', { target: '#drpMrAutocomplete' });
  await app.fill('#drpMrAutocomplete', mr, { insideModal: true, note: `M.R. ${mr}` });
  await app.sleep(2);
  const opt = `xpath=//ngb-modal-window//*[@role="option"][normalize-space()="${mr}"]`;
  if (!app.failed) bc.needData((await app.page.locator(opt).count()) > 0, `M.R. ${mr} (MR master)`);
  await app.click(opt, { insideModal: true });
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Update")]', { insideModal: true, note: 'Update the M.R. details' });
  await app.sleep(2);
  await app.click('xpath=//button[contains(normalize-space(),"Update") and contains(normalize-space(),"F10")]', { note: `Update the party (M.R. = ${mr})` });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await os.home(app);
}
// ------------------------------------------------------------------------------------------------ the test
const SALT = 'QA_SALT_PARA';
const ITEM_A = 'QA_PARA_500_A';
const ITEM_B = 'QA_PARA_500_B';
const rowOf = (name: string, last = false) => `xpath=${last ? '(//ngb-modal-window)[last()]' : '//ngb-modal-window'}//div[@role="row"][.//div[@role="gridcell"][normalize-space()="${name}"]]`;

/** Stock shown on the row of `name` in the open list (the column whose header says Stock). */
async function stockIn(app: App, name: string, last = false): Promise<number | null> {
  bc.guard(app);
  const v = await app.page.evaluate(([n, lst]) => {
    const ms = [...document.querySelectorAll('ngb-modal-window')].filter((m) => m.getClientRects().length);
    const m = lst ? ms[ms.length - 1] : ms[0];
    if (!m) return null;
    const head = [...m.querySelectorAll('.ag-header-cell[col-id]')].find((h) => /stock/i.test((h as HTMLElement).innerText || '') || /stock/i.test(h.getAttribute('col-id') || ''));
    if (!head) return null;
    const id = head.getAttribute('col-id');
    const row = [...m.querySelectorAll('[role=row][row-index]')].find((r) => [...r.querySelectorAll('[role=gridcell]')].some((c) => ((c as HTMLElement).innerText || '').trim() === n));
    const idx = row?.getAttribute('row-index');
    const cell = [...m.querySelectorAll(`[role=row][row-index="${idx}"] [col-id="${id}"]`)].pop() as HTMLElement | undefined;
    return cell ? cell.innerText.trim() : null;
  }, [name, last] as const);
  await app.note(`Stock of ${name}: ${v ?? '(not read)'}`);
  return v === null ? null : os.num(v);
}

test('Salt-wise item search in the sale bill offers substitutes with stock',
  { tag: ['@TC_CHEM_135', '@p1', '@sales', '@salt'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_135', createsData: true });
  const party = os.freshName('QA_Party_CHEM_135');

  await app.useCompany(CHEMIST);
  await newDebtor(app, party);

  await test.step('1. Open Sale > Bill > Create (Alt+N)', async () => {
    await newBill(app);
  });

  await test.step('2. Pick party QA_Party_Debtor and press Enter until the cursor is in the Item cell', async () => {
    await billParty(app, party);
    await app.click(cellX(0, 'itemLinkID'), { note: 'Product cell' });
  });

  await test.step('3. Type QA_PARA to open the Select Item list', async () => {
    await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
    await app.waitText('Select Item');
    await app.fill('input#searchItems', 'QA_PARA', { insideModal: true, note: 'QA_PARA' });
    await app.sleep(2);
  });

  await test.step("4. Press F8 (button 'Salt', id btnSalt) to switch the list to salt-wise search", async () => {
    await app.press('F8', { note: 'F8 Salt' });
    await app.sleep(2);
  });

  await test.step('5. Type QA_SALT_PARA in the search box', async () => {
    await app.fill('input#searchItems', SALT, { insideModal: true, note: `Salt ${SALT}` });
    await app.sleep(3);
  });

  await test.step('6. Read the rows listed and their Stock column', async () => {
    bc.guard(app);
    bc.needData((await app.page.locator(rowOf(ITEM_A)).count()) > 0 || (await app.page.locator(rowOf(ITEM_B)).count()) > 0,
      `salt ${SALT} with items ${ITEM_A} (stock 0) and ${ITEM_B} (stock 20)`);
    expect(await app.page.locator(rowOf(ITEM_A)).count(), `Salt-wise list shows ${ITEM_A}`).toBeGreaterThan(0);
    expect(await app.page.locator(rowOf(ITEM_B)).count(), `Salt-wise list shows ${ITEM_B}`).toBeGreaterThan(0);
    expect(await stockIn(app, ITEM_A), `${ITEM_A} stock 0`).toBe(0);
    expect(await stockIn(app, ITEM_B), `${ITEM_B} stock 20`).toBe(20);
    const names = (await app.page.locator('ngb-modal-window:visible [role=row][row-index] [col-id="Product"]').allInnerTexts()).map((x) => x.trim()).filter(Boolean);
    await app.note(`Salt-wise list: ${JSON.stringify(names)}`);
    // QUESTION: the item name column is assumed to be col-id Product (as in the Counter Sale item list recording)
    expect(names.filter((n) => n !== ITEM_A && n !== ITEM_B), 'items of other salts are NOT listed').toEqual([]);
  });

  await test.step("7. Highlight QA_PARA_500_A and press F7 (button 'Substitute', id btnSubstitute)", async () => {
    await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${ITEM_A}"]`, { insideModal: true, note: `Highlight ${ITEM_A}` });
    await app.press('F7', { note: 'F7 Substitute' });
    await app.sleep(3);
  });

  await test.step('8. Read the substitute list; highlight QA_PARA_500_B and press Enter', async () => {
    bc.guard(app);
    expect(await app.page.locator(rowOf(ITEM_B, true)).count(), `Substitute list for ${ITEM_A} offers ${ITEM_B}`).toBeGreaterThan(0);
    expect(await stockIn(app, ITEM_B, true), `${ITEM_B} with stock 20`).toBe(20);
    await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${ITEM_B}"]`, { insideModal: true, note: `Highlight ${ITEM_B}` });
    await app.press('Enter', { note: `Take ${ITEM_B}` });
    await app.sleep(3);
    await app.press('Escape', { optional: true, ifText: 'Closing Qty.', note: 'Close the batch window if it opened' });
    await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(normalize-space(),"${ITEM_B}")]`, { note: `After Enter, ${ITEM_B} is placed in the item row` });
  });

  await test.step('9. Press Esc and close the bill without saving', async () => {
    await os.home(app);
    // Nothing is saved: the bill was left without F10
  });
});
