/**
 * Steps shared by the Report Designer specs FE_RD_002-047 (Downloads/TestCases (3).xlsx, sheet "Report Designer",
 * written 14-Dec-2026 WITHOUT a live run: the login was in use). Each function is one manual step of the sheet.
 *
 * What is known and from where:
 *  - Report Designer = Utilities & Tools > Report Designer, route /setup/Customtemplate (CustomTemplateComponent,
 *    backend/knowledge/masters_admin.yaml, screens_index.yaml). Its ngOnInit opens the same DateValidation window as
 *    Invoice Design (title "Only For Service Providers"; Custom.template.component.ts:61-85), and both screens use the
 *    SAME sessionStorage key 'isSessionExpired' - so the password box is #txtdatevalidation and the password is
 *    invoiceDesign.spPassword() (live-verified on Invoice Design, 11-Dec-2026).
 *  - The page is a sibling of Manage Template (manage.template.component.ts): same form controls (reporttypeform,
 *    reportform), ngAfterViewInit focuses 'comptype', Create New = value -1 (openAddPopup), buttons Set Default,
 *    Export, Delete, Preview, Import. The ids below are the LIVE ids of Manage Template (invoiceDesign.ts) and are
 *    assumed to be the same here. TODO live: confirm select#comptype / select#Txtreport / #txtNamefrom /
 *    #btn-Set Default / #btn-Export / #btn-Delete / #btn-Preview / input#fileType on /setup/Customtemplate.
 *  - The designer is FastReport ('Marg Online Designer') in an iframe (invoiceDesign.designer()). The data source and
 *    field names of a CUSTOM report (Home/Design -> GetCustomReportDesignData) are not in the KB: fields are found by
 *    their text in the Data tree, ignoring case, spaces and '_' (TODO live: the real field names).
 *  - Report Type values come from CustomSeries (not in the KB): the type is chosen by its shown text.
 */
import { perLogin } from './loginFiles';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { expect } from '@playwright/test';
import type { Frame, Locator, Page } from '@playwright/test';
import type { App } from './app';
import * as id from './invoiceDesign';

export const COMPANY = 'QA GST Chemist';
/** the second QA company of the isolation / import cases (sheet: QA Grocery) */
export const OTHER_COMPANY = 'QA Grocery';
export const ROUTE = '/setup/Customtemplate';
export const GATE_INPUT = id.GATE_INPUT;
/** the window title (code: "Only For Service Providers"; Invoice Design showed "Only For Service Provider." live) */
export const GATE_TITLE = 'Only For Service Provider';

// TODO live: ids assumed equal to Manage Template (live ids in invoiceDesign.ts)
export const REPORT_TYPE = 'select#comptype, select[formcontrolname="reporttypeform"]';
export const REPORT = 'select#Txtreport, select[formcontrolname="reportform"]';
export const NAME_BOX = 'ngb-modal-window #txtNamefrom';
export const BTN_SET_DEFAULT = '[id="btn-Set Default"]';
export const BTN_EXPORT = '[id="btn-Export"]';
export const BTN_DELETE = '[id="btn-Delete"]';
export const BTN_PREVIEW = '[id="btn-Preview"], button[title="Preview"]';
export const IMPORT_INPUT = 'input#fileType';

/** The shared report of most cases (sheet name). */
export const SALE_REPORT = 'QA_RD_SaleDaily';
/** Fields of QA_RD_SaleDaily (sheet Test Data of FE_RD_010). */
export const SALE_FIELDS = ['Bill No', 'Bill Date', 'Party Name', 'Bill Amount'];
/** FastReport band of a new report where the fields go (FastReport default names). TODO live. */
export const DATA_BAND = 'Data1';
export const SUMMARY_BAND = 'ReportSummary1';

/** Exported file kept between FE_RD_025 and FE_RD_026/028/029 (git-ignored test-scripts/.auth). */
export const EXPORT_FILE = perLogin('.auth/QA_RD_SaleDaily_export.mrg'); // one per login; exported again when missing

const pad = (n: number) => String(n).padStart(2, '0');

/** A name no other run uses: <prefix>_<ddHHmmss>. */
export function freshName(prefix: string): string {
  const d = new Date();
  return `${prefix}_${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

/** 'Bill No' ~ 'BillNo' ~ 'bill_no' */
export const norm = (s: string) => String(s ?? '').toLowerCase().replace(/[\s_.]+/g, '');

/** dd-mm-yyyy and dd/mm/yyyy of today (the preview format is not known: TODO live). */
export function todayForms(): string[] {
  const d = new Date();
  const a = `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
  return [a, a.replace(/-/g, '/')];
}

// ------------------------------------------------------------------------------------------------ gate

/** A fresh-tab state: the session has not unlocked Invoice Design / Report Designer yet. */
export async function forgetUnlock(page: Page): Promise<void> {
  await page.evaluate(() => sessionStorage.removeItem('isSessionExpired'));
}

export async function unlocked(page: Page): Promise<string | null> {
  return page.evaluate(() => sessionStorage.getItem('isSessionExpired'));
}

/** Leave any open window for the Dashboard (the designer is an iframe: Alt+H would go into it). */
export async function toDashboard(app: App): Promise<void> {
  await id.toDashboard(app.page);
}

/** Open the QA company (retries the empty Organisation List, as invoiceDesign.enterCompany). */
export async function enterCompany(app: App, name = COMPANY): Promise<void> {
  await id.enterCompany(app, name);
}

/** Open Utilities & Tools > Report Designer (by its route); the gate window may or may not come. */
export async function gotoDesigner(app: App): Promise<void> {
  await app.goto(ROUTE);
  await app.sleep(2);
}

/** Type a password into the gate and press Enter. */
export async function typeGate(app: App, password: string): Promise<void> {
  const box = app.page.locator(GATE_INPUT);
  await box.fill(password);
  await box.press('Enter');
  await app.sleep(3);
}

/** Open Report Designer and pass the password when it is asked; waits for the Report Type list to be filled. */
export async function openDesigner(app: App): Promise<void> {
  await gotoDesigner(app);
  if (await id.gateShown(app.page)) await typeGate(app, id.spPassword());
  await app.page.locator(REPORT_TYPE).first().waitFor({ state: 'visible', timeout: 30000 });
  await expect.poll(async () => (await reportTypes(app.page)).length, { message: 'Report Type list is filled', timeout: 30000 }).toBeGreaterThan(1);
  await app.sleep(1);
}

// ------------------------------------------------------------------------------------------------ Report Type / Report

export async function reportTypes(page: Page): Promise<string[]> {
  return (await page.locator(REPORT_TYPE).first().locator('option').allTextContents()).map((s) => s.trim()).filter(Boolean);
}

export async function reportNames(page: Page): Promise<string[]> {
  return (await page.locator(REPORT).first().locator('option').allTextContents()).map((s) => s.trim());
}

/** The shown text of the selected option of a select ('' when none). */
export async function shown(page: Page, sel: string): Promise<string> {
  return ((await page.locator(sel).first().evaluate((e) => (e as HTMLSelectElement).selectedOptions[0]?.text ?? '').catch(() => '')) || '').trim();
}

/**
 * Report Type = `type` (by its text: exact, else the first that starts with it, e.g. 'Sale' -> 'Sale Bill').
 * TODO live: the custom Report Type captions (CustomSeries) are not in the KB.
 */
export async function chooseType(app: App, type: string): Promise<void> {
  const page = app.page;
  const opts = await reportTypes(page);
  const want = opts.find((o) => norm(o) === norm(type)) ?? opts.find((o) => norm(o).startsWith(norm(type)));
  if (!want) throw new Error(`Report Type has no "${type}". Offered: ${opts.join(', ')}`);
  await page.locator(REPORT_TYPE).first().selectOption({ label: want });
  await page.waitForFunction((s) => ((document.querySelector(s) as HTMLSelectElement | null)?.options.length ?? 0) > 1,
    'select#Txtreport, select[formcontrolname="reportform"]', { timeout: 30000 }).catch(() => undefined);
  await app.sleep(1.5);
  await app.note(`Report Type = ${want}`);
}

/** Choose a report in the Report list; returns the designer frame. */
export async function openReport(app: App, name: string): Promise<Frame> {
  await app.page.locator(REPORT).first().selectOption({ label: name });
  return id.designer(app.page);
}

/** Choose a report in the Report list without waiting for the designer (Delete / Set Default / Export / Preview). */
export async function selectReport(app: App, name: string): Promise<void> {
  await app.page.locator(REPORT).first().selectOption({ label: name });
  await app.sleep(3);
}

/** Report = Create New -> the name popup is open. */
export async function startCreateNew(app: App): Promise<void> {
  await app.page.locator(REPORT).first().selectOption('-1');
  await app.page.locator(NAME_BOX).waitFor({ state: 'visible', timeout: 15000 });
  await app.sleep(1);
}

/** Create New -> name -> Save in the popup -> the designer of the new report (frame). */
export async function createNew(app: App, name: string): Promise<Frame> {
  await startCreateNew(app);
  await app.page.locator(NAME_BOX).fill(name);
  await app.page.locator('ngb-modal-window #btn-Save').click();
  await app.sleep(8);                         // the designer is loaded again for the new report
  return id.designer(app.page);
}

// ------------------------------------------------------------------------------------------------ designer

/** Every collapsed node of the designer's Data tree opened (Data Sources and each source), at most `rounds` passes. */
export async function expandDataTree(app: App, fr: Frame, rounds = 4): Promise<void> {
  if (!(await fr.locator('.data-pane').isVisible().catch(() => false))) await fr.locator('a.cstn-control.data').click();
  await app.sleep(1.5);
  for (let r = 0; r < rounds; r++) {
    const closed = fr.locator('.data-pane .fr-tree-view__node__expand:not(.fr-tree-view__node__expand--open)');
    const n = Math.min(await closed.count(), 40);
    if (!n) break;
    for (let i = n - 1; i >= 0; i--) await closed.nth(i).click({ timeout: 2000 }).catch(() => undefined);
    await app.sleep(1);
  }
}

/** The Data tree node of a field, matched by text ignoring case, spaces and '_' (first match). */
export async function fieldNode(fr: Frame, field: string): Promise<Locator | null> {
  const nodes = fr.locator('.data-pane .fr-tree-view__node__content');
  const texts = await nodes.allInnerTexts().catch(() => [] as string[]);
  const i = texts.findIndex((t) => norm(t) === norm(field));
  return i < 0 ? null : nodes.nth(i);
}

/** All field names the Data tree offers (after expandDataTree). */
export async function dataFields(fr: Frame): Promise<string[]> {
  return (await fr.locator('.data-pane .fr-tree-view__node__content').allInnerTexts().catch(() => [] as string[])).map((s) => s.trim()).filter(Boolean);
}

/** Drag each field into `band`, side by side. Throws when a field is not in the Data tree. */
export async function addFields(app: App, fr: Frame, fields: string[], band = DATA_BAND): Promise<void> {
  await expandDataTree(app, fr);
  let dx = 150;
  for (const f of fields) {
    const n = await fieldNode(fr, f);
    if (!n) throw new Error(`The designer's Data tree has no field "${f}". Fields: ${(await dataFields(fr)).slice(0, 80).join(', ')}`);
    await id.dragIntoBand(app, fr, n, band, dx);
    dx += 130;
  }
}

/** The design text contains every field (the designer draws objects as '[Source.Field]'). */
export async function designHas(fr: Frame, field: string): Promise<boolean> {
  return norm(await id.designText(fr)).includes(norm(field));
}

/** Report > Save inside the designer. */
export async function saveDesign(app: App): Promise<void> {
  await id.saveDesign(app);
}

/**
 * Precondition: `name` exists under Report Type `type` (made when missing: Create New, the fields, Save).
 * Leaves the page on Report Designer with the type chosen.
 */
export async function ensureReport(app: App, type: string, name: string, fields: string[] = SALE_FIELDS): Promise<void> {
  await chooseType(app, type);
  if ((await reportNames(app.page)).includes(name)) return;
  await app.note(`Precondition: report ${name} is missing under ${type} - creating it`);
  const fr = await createNew(app, name);
  await addFields(app, fr, fields);
  await saveDesign(app);
  await reopen(app, type);
  expect(await reportNames(app.page), `precondition report ${name} saved`).toContain(name);
}

/** Leave Report Designer and open it again (same tab, no password), Report Type = `type`. */
export async function reopen(app: App, type: string): Promise<void> {
  await toDashboard(app);
  await openDesigner(app);
  await chooseType(app, type);
}

// ------------------------------------------------------------------------------------------------ delete / default / export / import

/** Delete -> 'Are you sure you want to delete ?' -> Yes / No. Returns the toasts seen after it. */
export async function deleteSelected(app: App, answer: 'Yes' | 'No'): Promise<string> {
  const { pageNow, getToasts } = await import('./safety');
  const t0 = await pageNow(app.page);
  await app.page.locator(BTN_DELETE).first().click();
  await app.waitText('Are you sure you want to delete');
  await app.screenshot(`rd_delete_confirm_${answer}`);
  await app.click(answer === 'Yes' ? '#btnYes' : '#btnNo', { insideModal: true, note: `Delete confirmation: ${answer}` });
  await app.sleep(4);
  return (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => String(t.t)).join(' | ');
}

/** Delete `name` under `type` when it is listed (clean-up; Delete > Yes). */
export async function deleteIfThere(app: App, type: string, name: string): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await chooseType(app, type);
    if (!(await reportNames(app.page)).includes(name)) return;
    await selectReport(app, name);
    await deleteSelected(app, 'Yes');
    await reopen(app, type);
  }
}

/**
 * Export the selected report: Export -> Save As window -> file name -> Save -> a .mrg downloads.
 * TODO live: the SaveAsComponent ids (name box, Save button) are assumed: the window's only text box and its Save.
 */
export async function exportSelected(app: App, fileName: string, saveTo = EXPORT_FILE): Promise<string> {
  const page = app.page;
  await page.locator(BTN_EXPORT).first().click();
  await app.sleep(2);
  const box = page.locator('ngb-modal-window input[type="text"]:visible, ngb-modal-window input:not([type]):visible').first();
  await box.fill(fileName);
  const [dl] = await Promise.all([
    page.waitForEvent('download', { timeout: 60000 }),
    page.locator('ngb-modal-window').last().locator('#btn-Save, button:has-text("Save"), button:has-text("OK")').first().click(),
  ]);
  fs.mkdirSync(path.dirname(saveTo), { recursive: true });
  await dl.saveAs(saveTo);
  await app.note(`Exported ${dl.suggestedFilename()} -> test-scripts/${saveTo}`);
  return dl.suggestedFilename();
}

/** Import a file (input#fileType); returns the message(s) the app showed. */
export async function importFile(app: App, file: string): Promise<string> {
  return id.importDesign(app, file);
}

/** A scratch file for the import cases, in the test's output folder. */
export function scratchFile(app: App, name: string, content: string | Buffer): string {
  fs.mkdirSync(app.outDir, { recursive: true });
  const f = path.join(app.outDir, name);
  fs.writeFileSync(f, content);
  return f;
}

/** The exported design (FE_RD_025); made by exporting QA_RD_SaleDaily when it is missing. */
export async function ensureExportFile(app: App): Promise<string> {
  if (fs.existsSync(EXPORT_FILE)) return EXPORT_FILE;
  await app.note(`Precondition: ${EXPORT_FILE} is missing - exporting ${SALE_REPORT} first (FE_RD_025 steps)`);
  await ensureReport(app, 'Sale', SALE_REPORT);
  await selectReport(app, SALE_REPORT);
  await exportSelected(app, 'QA_RD_SaleDaily_export');
  return EXPORT_FILE;
}

// ------------------------------------------------------------------------------------------------ preview (Report Designer page)

/** Preview button of Report Designer -> the 'Custom Report preview' window (Htmlprint). Returns its text (frames + PDF). */
export async function previewSelected(app: App): Promise<string> {
  await app.page.locator(BTN_PREVIEW).first().click();
  await app.sleep(10);
  await app.screenshot('rd_preview');
  return id.previewText(app.page);
}

/** Collects console errors from now on (the 'no report chosen' preview case). */
export function watchConsole(app: App): () => string[] {
  const errs: string[] = [];
  const on = (m: import('@playwright/test').ConsoleMessage) => { if (m.type() === 'error') errs.push(m.text()); };
  const onErr = (e: Error) => errs.push(String(e.message));
  app.page.on('console', on);
  app.page.on('pageerror', onErr);
  return () => errs.slice();
}

// ------------------------------------------------------------------------------------------------ run from the Report menu

/**
 * Report menu > 'REPORT DESIGNER' group > the report: the custom report window (CustomPreview) opens.
 * TODO live: the side-menu path (menu.component.ts reportNavigation 'REPORT DESIGNER' group) was never recorded.
 */
export async function runFromMenu(app: App, name: string): Promise<void> {
  await toDashboard(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(normalize-space(.),"Report")]', { note: 'Side menu: Report' });
  await app.sleep(1.5);
  await app.click('xpath=//*[self::a or self::span or self::li or self::div][translate(normalize-space(text()),"abcdefghijklmnopqrstuvwxyz","ABCDEFGHIJKLMNOPQRSTUVWXYZ")="REPORT DESIGNER"]', { note: 'Report > Report Designer group' });
  await app.sleep(1.5);
  await app.click(`xpath=//*[self::a or self::span or self::li][normalize-space(.)="${name}"]`, { note: `Report ${name}` });
  await app.sleep(4);
}

/** Is `name` offered in the Report > Report Designer group (menu open)? */
export async function menuOffers(app: App, name: string): Promise<boolean> {
  await toDashboard(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(normalize-space(.),"Report")]', { note: 'Side menu: Report' });
  await app.sleep(1.5);
  await app.click('xpath=//*[self::a or self::span or self::li or self::div][translate(normalize-space(text()),"abcdefghijklmnopqrstuvwxyz","ABCDEFGHIJKLMNOPQRSTUVWXYZ")="REPORT DESIGNER"]', { optional: true, note: 'Report > Report Designer group' });
  await app.sleep(1.5);
  const n = await app.page.locator(`xpath=//*[self::a or self::span or self::li][normalize-space(.)="${name}"]`).count();
  await app.screenshot(`rd_menu_${name}`);
  return n > 0;
}

/** dd/mm/yyyy of the 1st of this month and today. */
export function thisMonth(): { from: string; to: string } {
  const d = new Date();
  return { from: `01/${pad(d.getMonth() + 1)}/${d.getFullYear()}`, to: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}` };
}

/**
 * In the custom report window: From / To (GetDateRange). TODO live: the date box ids (assumed #fromDate / #toDate,
 * the ids of the other report filters in backend/knowledge/extra/inventory_more.yaml) and the date format typed.
 */
export async function setPeriod(app: App, from: string, to: string): Promise<void> {
  await app.fill('#fromDate', from, { note: `From ${from}` });
  await app.fill('#toDate', to, { note: `To ${to}` });
  await app.sleep(1);
}

/** A button of the custom report window by its caption (Preview, Excel, CSV, Print). TODO live: the ids. */
export const reportButton = (caption: string) => `xpath=//button[normalize-space(.)="${caption}" or @title="${caption}" or contains(@id,"${caption}")]`;

/** Preview in the custom report window: returns every text of the PDF / frames. */
export async function runPreview(app: App): Promise<string> {
  await app.click(reportButton('Preview'), { note: 'Preview' });
  await app.sleep(10);
  await app.screenshot('rd_run_preview');
  return id.previewText(app.page);
}

// ------------------------------------------------------------------------------------------------ template designers (Stock Analysis, Sales Analysis, Day Book)

/**
 * Stock Analysis (Beta): the filter /report/Custom-reports-analysis/sm-itemstock -> OK -> the result
 * (/report/stocksummarydata/...). TODO live: the OK button caption/id (onClickOk).
 */
export async function openStockAnalysis(app: App): Promise<void> {
  await toDashboard(app);
  await app.goto('/report/Custom-reports-analysis/sm-itemstock');
  await app.sleep(4);
  await app.click(reportButton('OK'), { note: 'OK (onClickOk)' });
  await app.sleep(6);
}

/** Result page > Custom Design -> /report/ReportSummarystockTemplate. */
export async function openStockCustomDesign(app: App): Promise<void> {
  await app.click(reportButton('Custom Design'), { note: 'Custom Design (openCustomDesign)' });
  await app.page.waitForURL(/ReportSummarystockTemplate/i, { timeout: 30000 });
  await app.sleep(3);
}

/** The Template select of the stock template designer (ngModel selectedTemplateid). TODO live: its id. */
export const STOCK_TEMPLATE = 'select#selectedTemplateid, select[name="selectedTemplateid"], xpath=(//select[.//option[@value="-1"]])[1]';
export const STOCK_DELETE = '#btnDeleteTemplate';

/** Column check box of a template designer by its column caption. TODO live: the list markup (!element.hide). */
export const columnTick = (caption: string) =>
  `xpath=(//*[normalize-space(text())="${caption}"]/ancestor-or-self::*[.//input[@type="checkbox"]][1]//input[@type="checkbox"])[1]`;

/** The column captions in the designer's order (the draggable list). TODO live: markup. */
export async function designerColumns(page: Page): Promise<string[]> {
  return page.evaluate(() => [...document.querySelectorAll('[draggable="true"]')].map((e) => ((e as HTMLElement).innerText || '').trim()).filter(Boolean));
}

/** Template names of a template select. */
export async function selectTexts(page: Page, sel: string): Promise<string[]> {
  return (await page.locator(sel).first().locator('option').allTextContents()).map((s) => s.trim());
}

/** Name popup of a template designer (showHidePopup / Create New): type the name and confirm. TODO live: ids. */
export async function nameTemplate(app: App, name: string): Promise<void> {
  const box = app.page.locator('ngb-modal-window input[type="text"]:visible, .modal.show input[type="text"]:visible').first();
  await box.fill(name);
  await app.page.locator('ngb-modal-window, .modal.show').last().locator('button:has-text("Save"), button:has-text("OK")').first().click();
  await app.sleep(3);
}

/** Drag the column `what` onto the column `onto` (HTML5 drag-drop of the designer list). */
export async function dragColumn(app: App, what: string, onto: string): Promise<void> {
  const page = app.page;
  await page.locator(`xpath=(//*[@draggable="true"][normalize-space(.)="${what}"])[1]`)
    .dragTo(page.locator(`xpath=(//*[@draggable="true"][normalize-space(.)="${onto}"])[1]`)).catch(async (e) => {
      await app.note(`drag ${what} -> ${onto} failed: ${String(e).slice(0, 120)}`);
    });
  await app.sleep(1);
}

/** Sale Analysis report and its template designer (/report/templatesalesAnalysis). TODO live: menu and buttons. */
export async function openSalesAnalysisDesigner(app: App): Promise<void> {
  await toDashboard(app);
  await app.goto('/report/templatesalesAnalysis');
  await app.sleep(5);
}

/** Template Name box of the Sales Analysis / Day Book designers (id templateName). */
export const TEMPLATE_NAME = '#templateName, [name="templateName"], input[placeholder*="Template"]';
export const SAVE_TEMPLATE = 'xpath=//button[normalize-space(.)="Save Template" or normalize-space(.)="Save"]';

/** Messages / toasts shown since `t0`. */
export async function messagesSince(app: App, t0: number): Promise<string> {
  const { getToasts } = await import('./safety');
  const toasts = (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => String(t.t));
  const modal = await app.page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[]);
  return [...toasts, ...modal].join(' | ').replace(/\s+/g, ' ');
}

export async function now(app: App): Promise<number> {
  const { pageNow } = await import('./safety');
  return pageNow(app.page);
}

// ------------------------------------------------------------------------------------------------ Stock Analysis (Beta) template (FE_RD_037-042)

export const STOCK_TEMPLATE_NAME = 'QA_RD_StockCols';
export const STOCK_COLS = ['Item Code', 'Closing Qty', 'Closing Qty Valuation'];

/** Tick each column (show it) in the open template designer. */
export async function tickColumns(app: App, cols: string[]): Promise<void> {
  for (const c of cols) {
    if (!(await app.page.locator(columnTick(c)).isChecked().catch(() => false))) await app.click(columnTick(c), { note: `Tick ${c}` });
  }
}

/** Drag the columns so they follow Product in the given order (each dropped on the one before it). */
export async function orderAfterProduct(app: App, cols: string[]): Promise<void> {
  let prev = 'Product';
  for (const c of cols) {
    await dragColumn(app, c, prev);
    prev = c;
  }
}

/** The header captions of the stock result grid, left to right (AG Grid). */
export async function reportHeaders(page: Page): Promise<string[]> {
  return page.evaluate(() => [...document.querySelectorAll('.ag-header-row:last-child .ag-header-cell, .ag-header-cell')]
    .map((h) => ({ x: (h as HTMLElement).getBoundingClientRect().left, t: ((h as HTMLElement).innerText || '').trim() }))
    .filter((h) => h.t).sort((a, b) => a.x - b.x).map((h) => h.t))
    .then((a) => [...new Set(a)]);
}

/** The wanted captions in the order they appear in `list` (others left out). */
export function orderOf(list: string[], wanted: string[]): string[] {
  return list.filter((x) => wanted.some((w) => norm(w) === norm(x)))
    .map((x) => wanted.find((w) => norm(w) === norm(x))!);
}

/** Ticked columns of the open template designer, in the designer's order. */
export async function tickedInOrder(page: Page): Promise<string[]> {
  const out: string[] = [];
  for (const c of await designerColumns(page)) if (await page.locator(columnTick(c)).isChecked().catch(() => false)) out.push(c);
  return out;
}

/** Stock Analysis Custom Design: delete the template `name` when it is offered (clean-up / precondition). */
export async function deleteStockTemplate(app: App, name: string): Promise<void> {
  await openStockAnalysis(app);
  await openStockCustomDesign(app);
  if (!(await selectTexts(app.page, STOCK_TEMPLATE)).includes(name)) return;
  await app.page.locator(STOCK_TEMPLATE).first().selectOption({ label: name });
  await app.sleep(2);
  await app.click(STOCK_DELETE, { note: `Delete Template ${name}` });
  await app.sleep(1.5);
  await app.click('#btnYes', { insideModal: true, note: 'Confirm delete' });
  await app.sleep(3);
}

/** Precondition: the stock template `name` exists with `cols` (made with Create New when missing). */
export async function ensureStockTemplate(app: App, name: string, cols: string[] = STOCK_COLS): Promise<void> {
  await openStockAnalysis(app);
  await openStockCustomDesign(app);
  if ((await selectTexts(app.page, STOCK_TEMPLATE)).includes(name)) return;
  await app.note(`Precondition: stock template ${name} is missing - creating it`);
  await app.page.locator(STOCK_TEMPLATE).first().selectOption('-1');
  await app.sleep(1.5);
  await tickColumns(app, cols);
  await app.click(reportButton('Save'), { note: 'Save (saveTemplate)' });
  await app.sleep(2);
  await nameTemplate(app, name);
  await app.sleep(4);
}
