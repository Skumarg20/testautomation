/**
 * Purchase import steps for the Ashutosh Solanki sheet (tab 15-12-2026, TC_CPUR_089 / 091 / 094, TC_GARM_051).
 *
 * Live 18-Dec-2026 (probes P4-P6 on QA GST Billing General):
 *   - Utilities > Import Method = route /setup/importmethod. Fields: Method Name #UserforCompany (marg-autocomplete; a new
 *     name shows 'F2 - Create New': F2 opens 'Add Import Method' with #Name and its own #btn-Save), Import For radios
 *     Single / Multiple, Import Type #txtimportFrom (17 = Purchase Bill; it is cleared again after F2 - set it after the
 *     name), Import To #txtsavein (17 Bill / 19 Stock Receive / 20 Purchase Return), Row #txtrow, col #txtcol, File Path =
 *     label 'Upload Your File' around input#filepath (.xls/.xlsx/.csv), page Save #btn-Save (F10), Esc closes the page.
 *   - The file is sent to MargExcelDataImport/ImportExcelTemplateColumns with Import Type and Row / col
 *     (importmethod.component.ts _handlerReaderLoaded), so Import Type must be set before the file is chosen.
 *   - Product Mapping grid: col-ids productmappingExcelColumn / productmappingExcelColumnName / productmappingMargField
 *     (cellEditor 'unitlistdrp'); Header & Footer Mapping: FootermappingMargField / FootermappingExcelColumn / ...Row.
 *   - Utilities > Transaction Import = route /transactionimport (Method Name, Import To, Party / Item Show Un-Match,
 *     File Path, F11 Import) - the multi-bill import.
 */
import { expect } from '@playwright/test';
import type { App } from './app';
import * as os from './outstandingSteps';
import * as pur from './purchaseSteps';

const PAGE_SAVE = 'xpath=//button[@id="btn-Save"][not(ancestor::ngb-modal-window)]';
const MAP_ROW = (col: string) => `//div[@role="row"][.//div[@col-id="productmappingExcelColumnName"][normalize-space()="${col}"]]`;

/** Opens Utilities > Import Method (/setup/importmethod). */
export async function openImportMethod(app: App): Promise<void> {
  await pur.home(app);
  await app.goto('/setup/importmethod');
  await app.waitText('Product Mapping');
  await app.sleep(3);
}

/** Opens Utilities > Transaction Import (/transactionimport). */
export async function openTransactionImport(app: App): Promise<void> {
  await pur.home(app);
  await app.goto('/transactionimport');
  await app.waitText('Transaction Import');
  await app.sleep(3);
}

/** Method Name: type a new name, F2 'Create New', Save in 'Add Import Method'. */
export async function newMethodName(app: App, name: string): Promise<void> {
  await app.click('#UserforCompany', { note: 'Method Name' });
  for (const k of name) await app.page.keyboard.press(k === ' ' ? 'Space' : k);
  await app.note(`Method Name typed: ${name}`);
  await app.sleep(1.5);
  await app.press('F2', { note: "F2 - Create New" });
  await app.waitText('Add Import Method');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="Name"]', name, { insideModal: true, note: `Add Import Method: Method Name ${name}` });
  await app.click('xpath=//ngb-modal-window//button[@id="btn-Save"]', { insideModal: true, note: 'Add Import Method: Save' });
  await app.sleep(2.5);
  await app.assertValue('#UserforCompany', name);
}

/** Import For (Single / Multiple), Import Type = Purchase Bill, Import To, Row / col where the data starts. */
export async function importDetails(app: App, o: { multiple?: boolean; importTo?: 'Bill' | 'Stock Receive' | 'Purchase Return'; row?: number; col?: string } = {}): Promise<void> {
  const which = o.multiple ? 'Multiple' : 'Single';
  await app.click(`xpath=//span[normalize-space()="${which}"]/preceding-sibling::input[@type="radio"][1]`, { note: `Import For: ${which}` });
  await app.sleep(1);
  await app.select('#txtimportFrom', 'Purchase Bill', { note: 'Import Type: Purchase Bill' });
  await app.sleep(1);
  await app.select('#txtsavein', o.importTo ?? 'Bill', { note: `Import To: ${o.importTo ?? 'Bill'}` });
  await app.fill('#txtrow', String(o.row ?? 1), { note: `Row ${o.row ?? 1}` });
  await app.fill('#txtcol', o.col ?? 'A', { note: `col ${o.col ?? 'A'}` });
  await app.sleep(1);
}

/** File Path: click 'Upload Your File' and give `file` to the file picker. Returns the toasts shown. */
export async function chooseFile(app: App, file: string, area = 'Upload Your File'): Promise<{ picker: boolean; toasts: string }> {
  const toasts = os.watchToasts(app);
  let picker = false;
  const handler = async (fc: import('@playwright/test').FileChooser) => { picker = true; await fc.setFiles(file); };
  app.page.once('filechooser', handler);
  // live 18-Dec-2026 (TC_CPUR_091 run 1): the transparent input[type=file] lies over the 'Upload Your File' text and takes
  // the click, so the input of that box is clicked (the same user click; the file picker opens from it)
  const box = `xpath=(//*[normalize-space(text())="${area}"]/ancestor::label[1]//input[@type="file"])[1]`;
  const target = (await app.page.locator(box).count()) ? box : `xpath=(//*[normalize-space(text())="${area}"])[1]`;
  await app.click(target, { note: `File Path: ${area}` });
  await app.sleep(5);
  app.page.off('filechooser', handler);
  const t = await toasts();
  await app.note(`File picker ${picker ? 'opened: ' + file.split(/[\\/]/).pop() : 'did not open'}; messages: ${t || '(none)'}`);
  return { picker, toasts: t };
}

/** Rows of the Product Mapping grid: [Excel Column, Excel Column Name, Marg Books Field]. */
export async function mappingRows(app: App): Promise<string[][]> {
  // end a cell edit first, so the cells show their values and not an open field list
  await app.click('xpath=(//div[@role="row"]//div[@col-id="productmappingExcelColumnName"][normalize-space()])[1]', { optional: true, note: 'Product Mapping: first row' });
  await app.sleep(0.8);
  const rows = await app.page.evaluate(() => [...document.querySelectorAll('.ag-row')]
    .filter((r) => (r as HTMLElement).getClientRects().length && r.querySelector('[col-id="productmappingExcelColumnName"]'))
    .map((r) => ['productmappingExcelColumn', 'productmappingExcelColumnName', 'productmappingMargField']
      .map((c) => ((r.querySelector(`[col-id="${c}"]`) as HTMLElement | null)?.innerText || '').trim()))
    .filter((r) => r.some(Boolean))).catch(() => [] as string[][]);
  await app.note(`Product Mapping: ${JSON.stringify(rows)}`);
  return rows;
}

/** Product Mapping: sets the Marg Books Field of the Excel column `excelCol` to the first option matching `field`. */
export async function mapColumn(app: App, excelCol: string, field: RegExp): Promise<string> {
  const cell = `xpath=(${MAP_ROW(excelCol)}//div[@col-id="productmappingMargField"])[1]`;
  const nameCell = `xpath=(${MAP_ROW(excelCol)}//div[@col-id="productmappingExcelColumnName"])[1]`;
  // live 18-Dec-2026 (TC_CPUR_091 run 2): after the upload the app maps known headers itself (Qty -> Item Qty) and the
  // field list of a row leaves out the fields already in use. End any cell edit first (click the name cell) and keep
  // a field that is already the wanted one.
  await app.click(nameCell, { note: `'${excelCol}' row` });
  await app.sleep(0.8);
  const now = ((await app.page.locator(cell).innerText().catch(() => '')) || '').trim();
  if (now && !now.includes('\n') && field.test(now)) {
    await app.note(`'${excelCol}' is already mapped to ${now} by the app`);
    return now;
  }
  // live 18-Dec-2026 (run 3): Enter on the cell did not always open its field list; try double-click, click + Enter and
  // F2 in turn until this row's cell holds the <select> (run 2: a select of ~70 fields)
  const sel = app.page.locator(`${cell}//select`);
  const openers: [string, () => Promise<void>][] = [
    ['double-click', async () => { await app.dblclick(cell, { note: `Marg Books Field of '${excelCol}': double-click` }); }],
    ['click + Enter', async () => { await app.click(cell, { note: `Marg Books Field of '${excelCol}'` }); await app.press('Enter', { note: 'Enter: edit' }); }],
    ['F2', async () => { await app.click(cell, { note: `Marg Books Field of '${excelCol}'` }); await app.press('F2', { note: 'F2: edit' }); }],
  ];
  for (const [how, open] of openers) {
    await open();
    for (let t = 0; t < 12 && !(await sel.count()); t++) await app.page.waitForTimeout(250);
    if (await sel.count()) { await app.note(`'${excelCol}' field list opened by ${how}`); break; }
    await app.click(nameCell, { note: 'leave the cell' });
    await app.sleep(0.5);
  }
  const html = await app.page.locator(cell).evaluate((e) => (e as HTMLElement).outerHTML).catch(() => '');
  if (!(await sel.count())) await app.note(`'${excelCol}' cell without a field list: ${html.replace(/\s+/g, ' ').slice(0, 600)}`);
  expect(await sel.count(), `the field list of '${excelCol}' opens`).toBeGreaterThan(0);
  const opts = await sel.first().evaluate((x) => [...(x as HTMLSelectElement).options].map((o) => o.text.trim()));
  const picked = opts.find((o) => field.test(o)) || '';
  await app.note(`'${excelCol}' field options: ${JSON.stringify(opts)}`);
  expect(picked, `a Marg Books Field matching ${field} for '${excelCol}'`).not.toBe('');
  await sel.first().selectOption({ label: picked });
  await app.sleep(0.5);
  await app.click(nameCell, { note: 'leave the cell (the choice is kept)' });
  const after = ((await app.page.locator(cell).innerText().catch(() => '')) || '').trim();
  expect(after, `'${excelCol}' shows ${picked} after leaving the cell`).toBe(picked);
  await app.sleep(1);
  await app.note(`'${excelCol}' -> ${picked}`);
  return picked;
}

/** Page Save (F10). Returns the messages shown. */
export async function saveMethod(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.click(PAGE_SAVE, { note: 'F10 Save' });
  await app.sleep(4);
  const t = `${await toasts()} ${(await app.page.locator('ngb-modal-window').allInnerTexts().catch(() => [] as string[])).join(' ')}`.trim();
  await app.note(`After Save: ${t.replace(/\s+/g, ' ').slice(0, 300)}`);
  return t;
}

/** Does a saved import method `name` exist? (typed in Method Name; the autocomplete lists it) */
export async function methodExists(app: App, name: string): Promise<boolean> {
  await openImportMethod(app);
  await app.click('#UserforCompany', { note: 'Method Name' });
  for (const k of name) await app.page.keyboard.press(k === ' ' ? 'Space' : k);
  await app.sleep(2.5);
  const list = (await app.page.locator('xpath=//marg-autocomplete//*[self::li or self::button or @role="option"]').allInnerTexts().catch(() => [] as string[])).map((t) => t.trim());
  const there = list.includes(name);
  await app.note(`Method list for '${name}': ${JSON.stringify(list.slice(0, 15))} -> ${there ? 'exists' : 'missing'}`);
  return there;
}

/** Field patterns of the Marg Books Field list (labels confirmed by the first run of TC_CPUR_091). */
export const FIELD = {
  item: /^(item name|product name|item|product)$/i,
  qty: /^(item qty|qty|quantity|item quantity)$/i,
  rate: /^(purchase rate|rate|item rate|p\.? ?rate)$/i,
  mrp: /^(mrp|m\.r\.p\.?|item mrp)$/i,
};

/** Precondition: a saved import method `name` (Purchase Bill to Bill) mapping the columns of `file` with `map`
 *  (Excel column name -> field pattern). Created only when absent. */
export async function ensureMethod(app: App, name: string, file: string, map: Record<string, RegExp>, o: { multiple?: boolean } = {}): Promise<void> {
  if (await methodExists(app, name)) { await pur.home(app); return; }
  await app.note(`TEST DATA: import method '${name}' is missing: creating it`);
  await openImportMethod(app);
  await newMethodName(app, name);
  await importDetails(app, { importTo: 'Bill', row: 1, col: 'A', multiple: o.multiple });
  const up = await chooseFile(app, file);
  expect(up.picker, 'the file picker opens for the Excel file').toBe(true);
  await app.sleep(3);
  await mappingRows(app);
  for (const [col, re] of Object.entries(map)) await mapColumn(app, col, re);
  await mappingRows(app);
  const said = await saveMethod(app);
  expect(said, `import method '${name}' is saved`).toMatch(/saved|success/i);
  await pur.home(app);
}

const IMPORT_WIN = '(//ngb-modal-window[contains(.,"Import Bill")])[last()]';

/** On a new purchase bill (party picked): F11 in an EMPTY Invoice No. opens 'Import Bill'; EXCEL; Method; File;
 *  Show Un-Match; Proceed (F10). */
export async function f11ExcelImport(app: App, method: string, file: string, showUnMatch: 'All' | 'Un-Matched' = 'All'): Promise<void> {
  await app.click('input[id^="txtentryNo"]', { note: 'Invoice No.' });
  await app.fill('input[id^="txtentryNo"]', '', { note: 'Invoice No. empty (F11 opens Import Bill only from an empty Invoice No.)' });
  await app.press('F11', { target: 'input[id^="txtentryNo"]' });
  await app.waitText('Import Bill');
  await app.sleep(1.5);
  await app.click(`xpath=${IMPORT_WIN}//button[contains(normalize-space(),"EXCEL")]`, { insideModal: true, note: "Import From: EXCEL ('Purchase Import from Excel')" });
  await app.sleep(1.5);
  await app.click(`xpath=${IMPORT_WIN}//input[@id="UserforCompany"]`, { insideModal: true, note: 'Method Name' });
  for (const k of method) await app.page.keyboard.press(k === ' ' ? 'Space' : k);
  await app.sleep(2.5);
  const opt = `xpath=(${IMPORT_WIN}//marg-autocomplete//*[(self::li or self::button or @role="option")][normalize-space()="${method}"])[1]`;
  if (await app.page.locator(opt).count()) await app.click(opt, { insideModal: true, note: `Method ${method}` });
  else await app.press('Enter', { note: `Method ${method}: Enter` });
  await app.sleep(1.5);
  await app.page.locator(`xpath=${IMPORT_WIN}//input[@id="txtImportFile"]`).setInputFiles(file);
  await app.note(`File Path: ${file.split(/[\\/]/).pop()}`);
  await app.sleep(2);
  await app.select(`xpath=${IMPORT_WIN}//select[@id="txtShowUnMatch"]`, showUnMatch, { insideModal: true, note: `Show Un-Match: ${showUnMatch}` });
  await app.screenshot('import_bill_excel');
  await app.click(`xpath=${IMPORT_WIN}//button[@id="btn-Save"]`, { insideModal: true, note: 'Proceed | F10' });
  await app.sleep(5);
}
