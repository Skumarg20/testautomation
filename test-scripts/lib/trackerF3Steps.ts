/**
 * Steps of the tracker fix agent F3 (30-Dec-2026): Sales Promotions (Create Scheme) and the item Multi Unit window.
 * Own file (BRIEF.md rule 7): no shared lib file is changed for these cases.
 *
 * Scheme screen: selectors as masters/TC_GRBI_295 / TC_CMAS_168 (passed) and the 16-Dec drafts TC_GRBI_304..315:
 * side-menu search 'Master / Sales Promotions' -> 'Scheme Management'; F2 -> 'Create Scheme'; #txtSchemeName,
 * #ddlSchemeType, #ddlSelectionCriteria; applicability cells (fromdate, #txt-fromdate-0, #txt-todate-0, Enter, Enter,
 * #drp-days-0); 'Go To Grid' -> the pick window; detail-grid editors #drp-basis-0, #txt-fromquantity-0,
 * #txt-toquantity-0, #drp-unit-0, #drp-offertype-0, #txt-freequantity-0.
 *
 * Code (newmarg-webangular20 createscheme.component.ts, code KB 30-Dec-2026):
 *  - the field messages 'Basis is required.', 'From quantity is required.' ('No of item required.' for Buy X Get Y),
 *    'Unit is required.', 'Offer type required.', 'Free quantity is required.' come from validateBeforeNavigation
 *    (:1997-2138), which runs when the user moves on from the blank cell with Tab (tabToNextCell :991) or an arrow key
 *    (navigateToNextCell); the cell is put back in edit and the move is refused;
 *  - Save (saveData :1652-1995) keeps only complete rows (item, basis, from qty, unit, offer type, free qty > 0 for
 *    Item - Free/Discount, :1767) and with none left says 'Please enter the required details!' (ValidRequiredData).
 */
import { expect } from '@playwright/test';
import type { App } from './app';
import * as os from './outstandingSteps';
import * as cr from './controlRoom';
import * as qa from './qaCompany';
import { forceCloseModal, getToasts, pageNow } from './safety';
import { settle, waitReady } from './settle';
import { goto } from './basePage';
import { settings } from './config';

// ---------------------------------------------------------------- selectors
export const SAVE = 'xpath=//button[contains(normalize-space(.),"Save") or contains(normalize-space(.),"Update")][not(contains(normalize-space(.),"Parameter"))][not(ancestor::ngb-modal-window)]';
export const ESC_CLOSE = 'xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]';
export const GO_TO_GRID = 'xpath=//button[normalize-space()="Go to Grid" or normalize-space()="Go To Grid"]';
export const PICK_OK = 'xpath=//ngb-modal-window//button[normalize-space()="Ok"]';
export const PICK_SEARCH = 'xpath=//ngb-modal-window//input[contains(@placeholder,"Search") or @id="SearchBox" or @id="searchItems"]';
export const NEXT_LINE_CLOSE = 'xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]';
export const WARN_OK = 'xpath=//ngb-modal-window[not(.//*[contains(normalize-space(),"Item-Wise")])]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnOk"]';
export const YES = 'ngb-modal-window #btnYes >> visible=true';
export const LIST_SEARCH = 'xpath=//input[contains(@placeholder,"Search")][not(ancestor::ngb-modal-window)][not(@placeholder="Type to search")]';
export const schemeRow = (name: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@col-id][normalize-space()="${name}"]]`;
/** A cell of row 1 of the scheme DETAIL grid (the last grid that has the column). */
export const cellX = (col: string) => `(//div[@row-index="0"]//div[@col-id="${col}"])[last()]`;
export const BLANK = /^(|select.*|--.*)$/i;

// ---------------------------------------------------------------- what the app said
/** Every toast since page time `t0` (texts, oldest first). */
export async function toastsSince(app: App, t0: number): Promise<string[]> {
  if (app.failed) return [];
  return (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => String(t.t ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean);
}

/** Toasts since `t0` and the text of open windows (not the scheme screen itself); noted in the log. */
export async function saidSince(app: App, t0: number, label = 'The app said'): Promise<string> {
  if (app.failed) return '';
  const toasts = await toastsSince(app, t0);
  const boxes = (await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[]))
    .filter((b) => !/Selection Criteria/i.test(b));
  const text = [...toasts, ...boxes].join(' | ').replace(/\s+/g, ' ').trim();
  await app.note(`${label}: ${text || '(nothing)'}`);
  return text;
}

/** The focused cell of the scheme grids (ag-grid keeps the class ag-cell-focus on it): its col-id and row. */
export async function focusedCell(app: App): Promise<string> {
  if (app.failed) return '';
  return app.page.evaluate(() => {
    const c = document.querySelector('.ag-cell-focus, .ag-cell.ag-cell-inline-editing');
    const a = document.activeElement as HTMLElement | null;
    const row = c?.closest('[row-index]')?.getAttribute('row-index') ?? '';
    return `${c?.getAttribute('col-id') ?? '-'}@${row} (active ${a?.tagName ?? ''}#${a?.id ?? ''})`;
  }).catch(() => '');
}

// ---------------------------------------------------------------- scheme screen
/** Master > Sales Promotions by the side-menu search (masters/TC_GRBI_295, passed). */
export async function openSchemes(app: App): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Sales Prom', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Sales Promotions"]', { insideModal: true, note: 'Master > Sales Promotions' });
  await app.waitText('Scheme Management');
  await app.sleep(2);
}

/** Create/F2 on the scheme list: the Create Scheme screen. */
export async function newScheme(app: App): Promise<void> {
  await app.press('F2', { note: 'Create/F2: new scheme' });
  await app.waitText('Create Scheme');
  await app.sleep(2.5);
}

/** Options of a select box (text, trimmed). */
export async function optionsOf(app: App, box: string): Promise<string[]> {
  if (app.failed) return [];
  return app.page.locator(`${box}:visible`).first()
    .evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => (o.text || '').trim())).catch(() => [] as string[]);
}

/** The option a select shows (text). */
export async function selectedText(app: App, box: string): Promise<string> {
  if (app.failed) return '';
  return app.page.locator(`${box}:visible`).first()
    .evaluate((e) => ((e as HTMLSelectElement).options[(e as HTMLSelectElement).selectedIndex]?.text || '').trim()).catch(() => '');
}

/** Scheme Name (none when `name` is ''), Scheme Type and, when given, Selection Criteria. */
export async function header(app: App, name: string, type: string, criteria?: string): Promise<void> {
  if (name) await app.fill('#txtSchemeName', name, { note: `Scheme Name ${name}` });
  await app.select('#ddlSchemeType', type, { note: `Scheme Type ${type}` });
  await app.sleep(1.5);
  if (criteria) await app.select('#ddlSelectionCriteria', criteria, { note: `Selection Criteria ${criteria}` });
  await app.sleep(1);
}

/** Open the From Date editor of applicability row 1: click the cell, then click / double-click / Enter until it shows. */
async function openFromDate(app: App): Promise<void> {
  const cell = 'xpath=//div[@row-index="0"]//div[@col-id="fromdate"]';
  const box = app.page.locator('#txt-fromdate-0:visible');
  await app.click(cell, { note: 'Applicability: From Date' });
  await app.sleep(1.5);
  if (!app.failed && !(await box.count())) {
    // the app's own way into the grid: Enter on the last header box runs moveToFirstGrid (createscheme.component.ts:928:
    // grid3, a default row when none, focusToGrid). Live 30-Dec (runs/F3_9 TC_GRBI_309, F3_2 TC_GRBI_313, slow screen):
    // clicks alone did not open the From Date editor.
    const last = (await app.page.locator('#ddlSelectionCriteria:visible').count()) ? '#ddlSelectionCriteria'
      : (await app.page.locator('#ddlmultiGroup:visible').count()) ? '#ddlmultiGroup' : '#ddlSchemeType';
    await app.press('Enter', { target: last, note: `Enter on ${last}: into the Applicability grid` });
    await app.sleep(2);
  }
  // a slow screen (runs/F3_2 TC_GRBI_313: typing the name took 12 s) needs more tries and longer waits
  const tries: [string, () => Promise<void>][] = [
    ['click', () => app.click(cell, { note: 'Second click starts editing' })],
    ['dblclick', () => app.dblclick(cell, { note: 'Double-click starts editing' })],
    ['Enter', () => app.press('Enter', { note: 'Enter starts editing' })],
    ['dblclick', () => app.dblclick(cell, { note: 'Double-click starts editing (again)' })],
    ['Enter', () => app.press('Enter', { note: 'Enter starts editing (again)' })],
    ['click', () => app.click(cell, { note: 'Click the From Date cell again' })],
  ];
  for (const [, act] of tries) {
    if (app.failed) break;
    await app.sleep(1.5);
    if (await box.count()) break;
    await act();
  }
  await app.sleep(1);
  await app.assertVisible('#txt-fromdate-0', { note: 'the From Date editor is open' });
}

/** Applicability row: From Date today, To Date `to`, From Time 12:00 am, To Time 11:59 pm (Enter), Days All. */
export async function applicability(app: App, to = '{today}'): Promise<void> {
  await openFromDate(app);
  await app.fill('#txt-fromdate-0', '{today}', { insideModal: true, note: 'From Date today' });
  await app.press('Enter');
  await app.sleep(1);
  await app.fill('#txt-todate-0', to, { insideModal: true, note: `To Date ${to}` });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter', { note: 'From Time 12:00 am (00:00)' });
  await app.sleep(1);
  await app.press('Enter', { note: 'To Time 11:59 pm (23:59)' });
  await app.sleep(1);
  await app.select('#drp-days-0', 'All', { note: 'Days: All' });
  await app.press('Enter');
  await app.sleep(1);
}

/** In the open pick window: search `name` (when there is a search box), tick its row, Ok. */
export async function pickInWindow(app: App, name: string): Promise<void> {
  await app.fill(PICK_SEARCH, name, { insideModal: true, optional: true, note: `Search ${name} in the pick window (when it has a search box)` });
  await app.sleep(2);
  // ag-grid draws a pinned checkbox column in its own row element: find the row-index of the name, tick that row
  const idx = app.failed ? '' : await app.page.evaluate((n) => {
    const cells = [...document.querySelectorAll('ngb-modal-window .ag-row .ag-cell')]
      .filter((c) => ((c as HTMLElement).innerText || '').trim() === n && (c as HTMLElement).offsetParent);
    return cells.length ? cells[0].closest('.ag-row')?.getAttribute('row-index') ?? '' : '';
  }, name).catch(() => '');
  const row = `//ngb-modal-window//div[contains(@class,"ag-row")][@row-index="${idx || 'none'}"]`;
  await app.click(`xpath=(${row}//*[contains(@class,"ag-selection-checkbox")] | ${row}//input[@type="checkbox"])[1]`,
    { insideModal: true, note: `Tick ${name} (row ${idx || 'not found'})` });
  await app.click(PICK_OK, { insideModal: true });
  await app.sleep(2);
}

/** Go to Grid with Selection Criteria Item: the 'Scheme Item-Wise' list opens; tick `item`, Ok: row 1 has the item. */
export async function gridItem(app: App, item: string): Promise<void> {
  await app.click(GO_TO_GRID, { note: 'Go to Grid (item list opens)' });
  await app.waitText('Scheme Item-Wise');
  await app.sleep(1);
  await pickInWindow(app, item);
  await app.assertVisible(`xpath=//div[@row-index="0"][contains(normalize-space(.),"${item}")]`, { note: `Row 1 is ${item}` });
}

/** The editor of a detail-grid cell of row 1 is there only while the cell is edited: open it when it is not there. */
export async function openCell(app: App, col: string, box: string): Promise<void> {
  if (app.failed) return;
  if (await app.page.locator(`${box}:visible`).count()) return;
  await app.dblclick(`xpath=${cellX(col)}`, { note: `Open the ${col} cell of row 1` });
  await app.sleep(1);
}

/** Type `value` in the text cell `col` of row 1 (#txt-<col>-0) and Enter. */
export async function cellText(app: App, col: string, value: string | number, note?: string): Promise<void> {
  const box = `#txt-${col}-0`;
  await openCell(app, col, box);
  await app.press('Control+a', { target: box });
  await app.fill(box, String(value), { insideModal: true, note: note ?? `${col} ${value}` });
  await app.press('Enter', { target: box });
  await app.sleep(1);
}

/** Choose `want` (a label, or the first option matching a pattern) in the select cell `col` of row 1 (#drp-<col>-0). */
export async function cellPick(app: App, col: string, want: string | RegExp, note?: string): Promise<void> {
  const box = `#drp-${col}-0`;
  await openCell(app, col, box);
  let label = typeof want === 'string' ? want : '';
  if (typeof want !== 'string') label = (await optionsOf(app, box)).find((o) => want.test(o)) ?? want.source;
  await app.select(box, label, { note: note ?? `${col}: ${label}` });
  await app.press('Enter');
  await app.sleep(1);
}

/**
 * What row 1 holds in column `col`: the chosen option when its select editor is open (#drp-<col>-0), the text box
 * value when its text editor is open, else the cell text.
 */
export async function cellValue(app: App, col: string): Promise<string> {
  if (app.failed) return '';
  const drp = app.page.locator(`#drp-${col}-0:visible`);
  if (await drp.count()) return selectedText(app, `#drp-${col}-0`);
  const txt = app.page.locator(`#txt-${col}-0:visible`);
  if (await txt.count()) return ((await txt.first().inputValue().catch(() => '')) || '').trim();
  return ((await app.page.locator(`xpath=${cellX(col)}`).first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
}

/** col-id of the grid column whose heading matches `head` (the last grid on the screen that has one). */
export async function colByHead(app: App, head: RegExp): Promise<string> {
  if (app.failed) return '';
  const id = await app.page.evaluate(([src, flags]) => {
    const re = new RegExp(src, flags);
    const hs = [...document.querySelectorAll('.ag-header-cell[col-id]')]
      .filter((h) => re.test(((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()));
    return hs.length ? hs[hs.length - 1].getAttribute('col-id') || '' : '';
  }, [head.source, head.flags] as const).catch(() => '');
  expect(id, `the grid has a column headed ${head}`).toBeTruthy();
  return id;
}

/**
 * Leave the cell `col` of row 1 blank and move on with Tab, as a user filling the row with the keyboard does: open
 * the cell when it is not being edited, empty a text editor, press Tab. Returns the toasts the move raised and notes
 * where the focus is afterwards (validateBeforeNavigation keeps it on the blank cell).
 */
export async function tabFromBlank(app: App, col: string, label: string): Promise<string> {
  if (app.failed) return '';
  const txt = `#txt-${col}-0`;
  const drp = `#drp-${col}-0`;
  if (!(await app.page.locator(`${txt}:visible, ${drp}:visible`).count())) {
    await app.dblclick(`xpath=${cellX(col)}`, { note: `Open the ${label} cell of row 1` });
    await app.sleep(1);
  }
  if (await app.page.locator(`${txt}:visible`).count()) {
    await app.press('Control+a', { target: txt });
    await app.press('Delete', { target: txt, note: `${label}: left blank` });
  }
  const t0 = await pageNow(app.page);
  await app.press('Tab', { note: `Tab out of the blank ${label} cell` });
  await app.sleep(1.5);
  const said = (await toastsSince(app, t0)).join(' | ');
  await app.note(`After Tab on the blank ${label}: the app said '${said || '(nothing)'}'; focus ${await focusedCell(app)}`);
  return said;
}

/**
 * Leave the blank cell `col` of row 1 the way a user does: Tab, and when the cursor is still in the cell, Enter.
 * Returns only what the app said while the user left the blank cell. Messages raised when the cursor ARRIVES in a cell
 * do not count: Enter after Basis shows 'From Quantity Is Required.' even when From Qty is then filled (live 30-Dec,
 * runs/F3_1 TC_GRBI_307), so they say nothing about the blank cell.
 */
export async function leaveBlank(app: App, col: string, label: string): Promise<string> {
  const said = [await tabFromBlank(app, col, label)];
  if (app.failed) return '';
  if (await app.page.locator(`#txt-${col}-0:visible, #drp-${col}-0:visible`).count()) {
    const t0 = await pageNow(app.page);
    await app.press('Enter', { note: `Enter on the blank ${label} cell (the cursor stayed there after Tab)` });
    await app.sleep(1.5);
    const e = (await toastsSince(app, t0)).join(' | ');
    await app.note(`After Enter on the blank ${label}: the app said '${e || '(nothing)'}'`);
    said.push(e);
  }
  return said.filter(Boolean).join(' | ');
}

/**
 * Leave the blank cell `col` as a user does - Tab, Enter when the cursor stays, then a click on the next cell `nextCol`
 * (editor `nextBox`) - and return everything the app said from the Tab until the next cell is open. Live 30-Dec
 * (runs/F3_5 TC_GRBI_304): Tab out of a blank Basis says 'Please Enter The Required Details!', Enter says nothing, and
 * 'Basis Is Required.' comes when the next cell is clicked.
 */
export async function leaveBlankTo(app: App, col: string, label: string, nextCol: string, nextBox: string): Promise<string> {
  if (app.failed) return '';
  const t0 = await pageNow(app.page);
  await leaveBlank(app, col, label);
  await openCell(app, nextCol, nextBox);
  await app.sleep(1.5);
  const said = (await toastsSince(app, t0)).join(' | ');
  await app.note(`Leaving the blank ${label} (Tab, Enter, a click on the next cell): the app said '${said || '(nothing)'}'`);
  return said;
}

/** Close the item window that opens for the next line (verified flow), when it is open. */
export async function closeNextLine(app: App): Promise<void> {
  await app.click(NEXT_LINE_CLOSE, { insideModal: true, optional: true, note: 'Close the item window that opens for the next line (when open)' });
  await app.sleep(1);
}

/** Click Save and return what the app said. */
export async function saveAndRead(app: App, note = 'Save'): Promise<string> {
  if (app.failed) return '';
  const t0 = await pageNow(app.page);
  await app.click(SAVE, { note });
  await app.sleep(3);
  return saidSince(app, t0, 'After Save the app said');
}

/** OK on a warning box, when one is open. */
export async function okWarning(app: App): Promise<void> {
  await app.click(WARN_OK, { insideModal: true, optional: true, note: 'OK on the warning (when it is a box)' });
  await app.sleep(1);
}

/** Esc Close on the scheme screen without saving (Yes to the close question). */
export async function leaveScheme(app: App): Promise<void> {
  await okWarning(app);
  await closeNextLine(app);
  await app.click(ESC_CLOSE, { insideModal: true, note: 'Esc: close without saving' });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
}

/** Search the open scheme list for `name`: how many rows show exactly that name. */
export async function searchList(app: App, name: string): Promise<number> {
  await app.fill(LIST_SEARCH, name, { note: `Search ${name || '(cleared)'}` });
  await app.sleep(2.5);
  if (app.failed) return -1;
  return name ? app.page.locator(`xpath=${schemeRow(name)}`).count() : 0;
}

/** Sales Promotions list (default status filter), search `name`: rows with exactly that name. */
export async function listed(app: App, name: string): Promise<number> {
  await openSchemes(app);
  return searchList(app, name);
}

/** Delete every list row named `name` (row delete button, verified in TC_SALE_097); for clean-up. */
export async function deleteScheme(app: App, name: string): Promise<void> {
  await openSchemes(app);
  for (let i = 0; i < 2; i++) {
    await app.fill(LIST_SEARCH, name, { optional: true });
    await app.sleep(2);
    if (!(await app.page.locator(`xpath=${schemeRow(name)}`).count().catch(() => 0))) break;
    await app.click(`xpath=${schemeRow(name)}//button[contains(@class,"del")]`, { optional: true, note: `Delete ${name}` });
    await app.click(YES, { optional: true, insideModal: true });
    await app.sleep(2);
  }
  await os.home(app);
}

// ---------------------------------------------------------------- item Multi Unit window (TC_GRBI_145 / 146)
// Code (code KB 30-Dec-2026): CreateItemComponent.openMultiUnitWindow (createitem.component.ts:2519, template
// createitem.component.html:238) opens ItemMultiUnitComponent, title 'Multi Unit', columns Unit / Name / Conversion Per /
// From / Pur. Rate / Sale Rate, selectors DefaultPurchaseUnitLinkId / DefaultSaleUnitLinkid (2324 = T), Pur. Rate /
// Sale Rate columns (2323 = T). Live 30-Dec: with 'No. of unit required ?' = 3 the form has 'Multi Unit' #btnMultiUnit.
// With Control Room 'No. of unit required ?' (2321) = 2 the item form shows the two-unit
// boxes Unit-2 (#secUnit) + Conversion (#txtunitConversion) and no Multi Unit button (live QA Grocery 30-Dec, probe
// F3_p1); the app's multi-unit code takes the window path only for more than 2 units ('noOfUnitRequired > 2 //For
// Pharmacy', transactionin / countersale). So the multi-unit cases set 2321 = 3 first (the fixture puts 2 back).

/** The open Multi Unit window. */
export const MU = '//ngb-modal-window[.//*[normalize-space()="Multi Unit"] or .//div[contains(@class,"ag-header-cell")][contains(normalize-space(.),"Conversion")]]';
export const ITEM_ROW = (n: string) => `//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${n}"]]`;
export const UNIT_COUNT = 'No. of unit required ?';
/** The Control Room row 'No. of unit required ?' (2321): a text box <input type="textbox" id="txt601" maxlength="1">
 *  (live QA Grocery 30-Dec, probe F3_p3). The shared Control Room helper does not see it (it scans input[type=text]), so
 *  it is read / set here, the way a user does: type the value, Tab, Esc -> Save Changes -> Save. */
const UNIT_BOX = 'input#txt601';

/**
 * Read (no `want`) or set Control Room 'No. of unit required ?'. Returns the value shown after the call. QA companies
 * only. Not in the settings journal (its put-back cannot set a text box): the case puts it back itself (putBackUnits).
 */
export async function unitCount(app: App, want?: string): Promise<string> {
  const page = app.page;
  await qa.requireTestCompany(page, `change ${UNIT_COUNT}`);
  const read = async () => {
    // from the dashboard: on another screen the Settings icon opens that screen's own settings (live 31-Dec, runs/F3_4
    // TC_GRBI_146: from the Item List it opened 'Item Settings' and the put-back failed)
    await forceCloseModal(page).catch(() => false);
    await goto(page, `${settings.BASE_URL}/dashboard`, false);
    await waitReady(page, 20000);
    if (!(await cr.openControlRoom(page))) throw new Error('Control Room did not open');
    await cr.rowsLive(page);
    const box = page.locator(UNIT_BOX).first();
    await box.waitFor({ state: 'attached', timeout: 15000 });
    return ((await box.inputValue()) || '').trim();
  };
  let before = '';
  try {
    before = await read();
    if (want === undefined || before === want) return before;
    const box = page.locator(UNIT_BOX).first();
    await box.scrollIntoViewIfNeeded();
    await box.fill(want);
    await box.press('Tab');
    await settle(page);
  } finally {
    if (want === undefined || before === want) await forceCloseModal(page).catch(() => false);
  }
  await cr.saveSetting(page);
  let now = '';
  try {
    now = await read();
  } finally {
    await forceCloseModal(page).catch(() => false);
  }
  console.log(`  [settings] Control Room '${UNIT_COUNT}': ${before} -> ${now} (wanted ${want})`);
  await app.note(`Control Room '${UNIT_COUNT}': ${before} -> ${now} (wanted ${want})`);
  await os.home(app);
  return now;
}

/** Put 'No. of unit required ?' back to `orig` (the QA baseline 2 when `orig` is 3, a leftover of a stopped run). */
export async function putBackUnits(app: App, orig: string): Promise<void> {
  if (!orig) return;
  const back = orig === '3' ? '2' : orig;
  try {
    const now = await unitCount(app, back);
    console.log(now === back ? `  SETTING BACK ${UNIT_COUNT} = ${back}` : `  SETTING BACK FAILED ${UNIT_COUNT} = ${back}: shows ${now} (put it back by hand in Control Room)`);
  } catch (e) {
    console.log(`  SETTING BACK FAILED ${UNIT_COUNT} = ${back}: ${String((e as Error).message).slice(0, 160)} (put it back by hand in Control Room)`);
  }
}

/** The unit part of the item form (labels / buttons / links that mention a unit), for the log. */
export async function unitArea(app: App): Promise<string> {
  if (app.failed) return '';
  return app.page.evaluate(() => {
    const out: string[] = [];
    const seen = new Set<Element>();
    [...document.querySelectorAll('label, button, a, span, i')].forEach((e) => {
      if (e.closest('ngb-modal-window') || e.closest('nav, aside, .sidebar, app-sidebar')) return;
      const t = ((e as HTMLElement).innerText || (e as HTMLElement).title || '').replace(/\s+/g, ' ').trim();
      if (!/unit|conversion/i.test(t) || t.length > 40) return;
      const box = e.closest('.form-group') || e.parentElement;
      if (!box || seen.has(box)) return;
      seen.add(box);
      out.push(`[${t}] ${(box as HTMLElement).outerHTML.replace(/_ngcontent-[\w-]+=""/g, '').replace(/\s+/g, ' ').slice(0, 420)}`);
    });
    return out.join(' #### ').slice(0, 3500);
  }).catch((e) => `(could not read: ${String(e).slice(0, 80)})`);
}

/** Item List -> F2 Create Item -> Item Code (when asked) and Product `item` -> Unit 1st PCS. */
export async function newItemForm(app: App, item: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create (F2)' });
  await app.waitText('Create Item');
  await app.sleep(3);
  const code = app.page.locator('#txtItemCode');
  if (!app.failed && (await code.isVisible().catch(() => false)) && !(await code.inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', item.slice(-20), { note: 'Item Code' });
  }
  await app.fill('#txtProduct', item, { note: `Item Name ${item}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.fill('#unit', 'PCS', { note: 'Unit 1st PCS' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#unit', 'PCS', { note: 'Unit 1st = PCS' });
}

/** The other mandatory item fields (as lib/testData.ensureUnit2Item): first HSN, a tax category, company Others. */
export async function itemMandatory(app: App): Promise<void> {
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.click('#taxxCategory', { note: 'Tax Category' });
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(1.5);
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
}

/** Open the Multi Unit window from the item form (logs the unit part of the form and how it opened). */
export async function openItemMultiUnit(app: App): Promise<void> {
  if (app.failed) return;
  await app.note(`Unit part of the item form: ${await unitArea(app)}`);
  const win = app.page.locator(`xpath=${MU}`);
  const tries: [string, string][] = [
    // live 30-Dec (runs/F3_4 TC_GRBI_145): with 3 units the form has 'Multi Unit' [button#btnMultiUnit 'ConversionConfigure']
    ['#btnMultiUnit', 'the Multi Unit button (#btnMultiUnit)'],
    ['xpath=(//*[not(ancestor::ngb-modal-window)][self::button or self::a or self::span or self::label or self::i or self::div][not(*[contains(translate(normalize-space(.),"MULTIUN","multiun"),"multi unit")])][contains(translate(normalize-space(.),"MULTIUN","multiun"),"multi unit") or contains(translate(@title,"MULTIUN","multiun"),"multi unit")])[1]', 'the Multi Unit button / link'],
    ['#txtunitConversion', 'the Conversion box'],
    ['xpath=(//label[normalize-space()="Conversion"])[1]', 'the Conversion label'],
  ];
  for (const [sel, what] of tries) {
    if (await win.first().isVisible().catch(() => false)) break;
    const loc = app.page.locator(sel).first();
    if (!(await loc.isVisible().catch(() => false))) { await app.note(`Open Multi Unit: ${what} is not on the screen`); continue; }
    await app.click(sel, { optional: true, note: `Open Multi Unit: click ${what}` });
    await app.sleep(2);
  }
  if (!(await win.first().isVisible().catch(() => false))) {
    const open = await app.page.evaluate(() => [...document.querySelectorAll('ngb-modal-window')].filter((m) => (m as HTMLElement).getClientRects().length)
      .map((m) => ((m as HTMLElement).innerText || '').replace(/\s+/g, ' ').slice(0, 300)).join(' #### ')).catch(() => '');
    await app.note(`Windows open after the click: ${open || 'none'}`);
  }
  await app.assertVisible(`xpath=${MU}`, { note: 'the Multi Unit window is open' });
}

/**
 * [col-id, heading] of every column the Multi Unit grid draws (header and row cells, after a scroll to the far right so
 * a wide grid draws them all), logged. Live 30-Dec (runs/F3_7 TC_GRBI_145): the grid shows no header texts; its columns
 * are 1 (unit no.), FromUnitLinkId (unit), 4 ('='), Quantity (conversion), ToUnitLinkId (base unit).
 */
export async function muColumns(app: App): Promise<[string, string][]> {
  if (app.failed) return [];
  const grab = () => app.page.evaluate((x) => {
    const m = document.evaluate(x, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue as Element | null;
    if (!m) return [] as [string, string][];
    const out = new Map<string, string>();
    m.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
      out.set(h.getAttribute('col-id') || '', ((h as HTMLElement).textContent || '').replace(/\s+/g, ' ').trim());
    });
    m.querySelectorAll('.ag-row [col-id]').forEach((c) => {
      const id = c.getAttribute('col-id') || '';
      if (!out.has(id)) out.set(id, '');
    });
    return [...out.entries()];
  }, MU).catch(() => [] as [string, string][]);
  const first = await grab();
  await app.page.evaluate((x) => {
    const m = document.evaluate(x, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue as Element | null;
    m?.querySelectorAll('.ag-center-cols-viewport, .ag-body-horizontal-scroll-viewport').forEach((v) => { (v as HTMLElement).scrollLeft = (v as HTMLElement).scrollWidth; });
  }, MU).catch(() => undefined);
  await app.sleep(0.8);
  const all = new Map<string, string>(first);
  for (const [c, t] of await grab()) if (!all.has(c) || (!all.get(c) && t)) all.set(c, t);
  await app.page.evaluate((x) => {
    const m = document.evaluate(x, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue as Element | null;
    m?.querySelectorAll('.ag-center-cols-viewport, .ag-body-horizontal-scroll-viewport').forEach((v) => { (v as HTMLElement).scrollLeft = 0; });
  }, MU).catch(() => undefined);
  const cols = [...all.entries()].filter(([c]) => c);
  await app.note(`Multi Unit columns: ${cols.map(([c, t]) => `${c}=${t || '(no heading)'}`).join(' | ')}`);
  return cols;
}

/** What the Multi Unit window holds: rows, buttons, selectors (for the log). */
export async function muDump(app: App, label: string): Promise<void> {
  if (app.failed) return;
  const d = await app.page.evaluate((x) => {
    const m = document.evaluate(x, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue as Element | null;
    if (!m) return '(no window)';
    const rows = [...m.querySelectorAll('.ag-center-cols-container .ag-row, .ag-center-cols-viewport .ag-row, .ag-row')].filter((r, i, all) => all.indexOf(r) === i).map((r) =>
      `${r.getAttribute('row-index')}: ` + [...r.querySelectorAll('[col-id]')].map((c) => `${c.getAttribute('col-id')}=${((c as HTMLElement).innerText || '').trim()}`).join(', '));
    const btns = [...m.querySelectorAll('button')].filter((b) => (b as HTMLElement).getClientRects().length).map((b) => `${b.id || '-'}:${((b as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()}`);
    const sels = [...m.querySelectorAll('select, input')].filter((b) => (b as HTMLElement).getClientRects().length).map((s) => `${s.tagName}#${s.id || ''}[${s.getAttribute('formcontrolname') || ''}]`);
    return `rows ${rows.join(' / ')}; buttons ${btns.join(', ')}; boxes ${sels.join(', ')}`;
  }, MU).catch((e) => `(could not read: ${String(e).slice(0, 80)})`);
  await app.note(`${label}: ${String(d).slice(0, 2500)}`);
}

/** Esc out of the Multi Unit window and the item form without saving. */
export async function closeItemForm(app: App): Promise<void> {
  for (let i = 0; i < 3; i++) {
    if (!(await app.page.locator(`xpath=${MU}`).first().isVisible().catch(() => false))
      && !(await app.page.getByText(/^(Create|Modify) Item$/).first().isVisible().catch(() => false))) break;
    await app.press('Escape', { optional: true, note: 'Esc' });
    await app.sleep(1);
    await app.click(YES, { optional: true, insideModal: true, note: 'Leave without saving: Yes' });
    await app.sleep(1.5);
  }
  await os.home(app);
}

/** Item List -> `item` -> Edit (F3): Modify Item. */
export async function modifyItem(app: App, item: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', item, { note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=${ITEM_ROW(item)}//div[@col-id="Product"]`, { note: `Row ${item}` });
  await app.click(`xpath=${ITEM_ROW(item)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit (F3) ${item}` });
  await app.waitText('Modify Item');
  await app.sleep(2);
}

/** Clean-up: delete item `item` (made by this run) when it is in the Item List. */
export async function deleteItem(app: App, item: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { optional: true, note: 'Item List (Alt+I)' });
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', item, { optional: true, note: `Search ${item}` });
  await app.sleep(3);
  if (!(await app.page.locator(`xpath=${ITEM_ROW(item)}`).count().catch(() => 0))) return;
  await app.click(`xpath=${ITEM_ROW(item)}//div[@col-id="Product"]`, { optional: true, note: `Row ${item}` });
  await app.click(`xpath=${ITEM_ROW(item)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Delete ${item}` });
  await app.click(YES, { optional: true, insideModal: true, note: 'Yes' });
  await app.sleep(3);
  await os.home(app);
}
