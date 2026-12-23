// TC_GRBI_397: Patient report labels read 'Customer' in a grocery / billing company   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml (draft, no robot steps) + backend/config/case_details.json (the
// sheet steps below, word for word). Code: patient.report.component.ts:206-207, 233-235 (bustype != chemist ->
// 'Customer').
// Test data: none is made: the case reads captions only (title, filter / selection captions, grid column headers),
// which are there with or without rows.
// The captions are the visible headings, labels, buttons and grid headers of the report page (the side menu left out).
// TODO live (sheet: UNVERIFIED): the report's menu entry - the Combined Report's 'Inventory Report' entry whose name
// contains 'Patient' or 'Customer' is taken; the period is set with the report's Alt+D date popup.
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as osr from '../../lib/outstandingReportSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as bc from '../../lib/barcodeSteps';
import { dmy, today } from '../../lib/render';

// ---------------------------------------------------------------- local report steps (no lib file is changed)
// Menu path Report > 'Combined Report' > 'Inventory Report' head: purchase/TC_CPUR_111. The grid is read by its HEADER
// TEXT with lib/outstandingReportSteps.readGrid (scrolls right so every column is drawn).
// TODO live: report/stock-parameter and report/stock-dump were never recorded: their filter is the PendingChallanReport
// filter reused (backend/knowledge/inventory.yaml), so group / store are chosen in the drop-down that offers them and
// OK / Show is pressed when the screen has one; the result columns are named by the server (Attribute<n> renamed to the
// parameter names, stockSummary-parameter.component.ts:317-331).
const LIST_SEARCH = 'xpath=//input[(@id="SearchBox" or starts-with(@placeholder,"Search")) and not(@id="controlRoomSearchField")][not(ancestor::ngb-modal-window)] >> visible=true';

/** Report (side menu): the 'Combined Report' window opens. */
async function combinedReport(app: App): Promise<void> {
  await os.home(app);
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]', { note: 'Report (side menu)' });
  await app.waitText('Combined Report');
  await app.sleep(1);
}

/** In the 'Combined Report' window: the 'Inventory Report' head -> `entry`. */
async function reportEntry(app: App, entry: string): Promise<void> {
  await app.clickText('Inventory Report', { note: "'Inventory Report' head" });
  await app.sleep(1.5);
  await app.click(`xpath=(//*[normalize-space(text())="${entry}"])[1]`, { note: entry });
  await app.sleep(4);
}

/** Report > 'Combined Report' > 'Inventory Report' > `entry`. */
async function inventoryReport(app: App, entry: string): Promise<void> {
  await combinedReport(app);
  await reportEntry(app, entry);
}

/** Is `option` offered by a drop-down of the screen? */
async function offered(app: App, option: string): Promise<boolean> {
  if (app.failed) return true;
  return (await app.page.locator(`xpath=//select[option[normalize-space()="${option}"]]`).count()) > 0;
}

/** Choose `option` in the drop-down that offers it (group / store); missing test data -> BLOCKED (environment). */
async function choose(app: App, option: string, what: string): Promise<void> {
  bc.needData(await offered(app, option), `${what} '${option}' in the report's drop-down`);
  await app.select(`xpath=(//select[option[normalize-space()="${option}"]])[1]`, option, { note: `${what}: ${option}` });
  await app.sleep(3);
}

/** OK / Show of the report filter, when the screen has one. */
async function show(app: App): Promise<void> {
  await app.click('xpath=(//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Show" or normalize-space()="F10 Ok"][not(ancestor::ngb-modal-window)])[last()]',
    { optional: true, note: 'OK / Show (when the filter has one)' });
  await app.sleep(4);
}

/** Type `text` in the report's search box. */
async function search(app: App, text: string): Promise<void> {
  await app.fill(LIST_SEARCH, text, { note: `Search ${text}` });
  await app.sleep(3);
}

/** A cell of a report row by its header caption (starts-with, letter case ignored). */
function cell(r: osr.GridRow | undefined, ...names: string[]): string {
  if (!r) return '';
  for (const n of names) {
    const k = Object.keys(r).find((h) => !h.startsWith('col:') && h.toLowerCase().replace(/\s+/g, ' ').startsWith(n.toLowerCase()));
    if (k) return r[k];
  }
  return '';
}
const isTotal = (r: osr.GridRow) => /grand\s*total|^\s*total\s*$/i.test(Object.values(r).join(' | ').slice(0, 80));
/** Data rows (Grand Total left out). */
const dataRows = (g: osr.Grid) => g.rows.filter((r) => !isTotal(r));
/** Data rows that name `item` in a cell. */
const rowsOf = (g: osr.Grid, item: string) => dataRows(g).filter((r) => Object.entries(r).some(([k, v]) => !k.startsWith('col:') && v.trim() === item));
const closingOf = (r: osr.GridRow | undefined) => os.num(cell(r, 'Closing Qty', 'Cl. Qty', 'Cl Qty', 'Closing', 'Balance'));
/** Rows of the variant color / size. */
const variant = (rows: osr.GridRow[], color: string, size: string) => rows.filter((r) => cell(r, 'Color', 'Colour') === color && cell(r, 'Size') === size);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** The report grid as shown now (logged). */
async function readReport(app: App, label: string): Promise<osr.Grid> {
  if (app.failed) return { heads: [], rows: [] };
  const g = await osr.readGrid(app);
  await app.note(`${label}: heads ${JSON.stringify(g.heads)}; ${g.rows.length} rows: ${JSON.stringify(g.rows.slice(0, 12)).slice(0, 1500)}`);
  return g;
}

/** Toasts that read like an error. */
const ERROR_TOAST = /error|went wrong|failed|exception|not found/i;

/** Combined Report > Inventory Report > the Patient / Customer report entry; returns the entry's name. */
async function openPatientReport(app: App): Promise<string> {
  await combinedReport(app);
  await app.clickText('Inventory Report', { note: "'Inventory Report' head" });
  await app.sleep(1.5);
  const name = app.failed ? '' : String(await app.page.evaluate(() => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => (e as HTMLElement).getClientRects().length).pop() || document.body;
    const hit = [...m.querySelectorAll('a, li, span, p, div')].find((e) => e.children.length === 0 && (e as HTMLElement).getClientRects().length > 0
      && /^(patient|customer)\b[\w\s/-]{0,30}$/i.test(((e as HTMLElement).innerText || '').trim()));
    return hit ? ((hit as HTMLElement).innerText || '').trim() : '';
  }));
  await app.note(`Patient / Customer report entry: "${name}"`);
  if (!app.failed) expect(name, 'the Inventory Report head has a Patient / Customer report').toBeTruthy();
  await app.click(`xpath=(//*[normalize-space(text())="${name}"])[1]`, { note: name });
  await app.sleep(4);
  return name;
}

/** Every visible caption of the report page (headings, labels, buttons, grid headers; not the side menu). */
async function captions(app: App): Promise<string[]> {
  if (app.failed) return [];
  const out = await app.page.evaluate(() => [...document.querySelectorAll('h1, h2, h3, h4, h5, h6, .title, .page-title, .card-title, label, button, th, .ag-header-cell-text, .ag-header-group-text')]
    .filter((e) => (e as HTMLElement).getClientRects().length > 0 && !(e as HTMLElement).closest('nav, aside, .sidebar, #lft-dropdown, [id^="menu"], .side-menu'))
    .map((e) => ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean));
  await app.note(`Captions: ${JSON.stringify(out).slice(0, 1500)}`);
  return out;
}

/** Open the report in company `co` for the current financial year; returns its entry name and captions. */
async function readCaptions(app: App, co: string): Promise<{ entry: string; caps: string[]; said: string }> {
  await app.useCompany(co);
  const toasts = os.watchToasts(app);
  const entry = await openPatientReport(app);
  await osr.reportDates(app, osr.fyStart(), dmy(today()));
  await show(app);
  const caps = await captions(app);
  await app.screenshot(`TC_GRBI_397_${co.replace(/\s+/g, '_')}`);
  return { entry, caps, said: await toasts() };
}

/** Expected 1 for one company: nothing reads 'Patient', the title / filter / columns read 'Customer'; no error. */
function customerOnly(r: { entry: string; caps: string[]; said: string }, co: string): void {
  expect.soft(r.entry, `${co}: the report's name reads 'Customer'`).toMatch(/customer/i);
  expect.soft(r.caps.filter((c) => /patient/i.test(c)), `${co}: no caption reads 'Patient'`).toEqual([]);
  expect.soft(r.caps.some((c) => /customer/i.test(c)), `${co}: the captions read 'Customer'`).toBe(true);
  expect.soft(r.said, `${co}: the report opens without an error`).not.toMatch(ERROR_TOAST);
}

test("Patient report labels read 'Customer' in a grocery / billing company",
  { tag: ['@TC_GRBI_397', '@p3', '@reports', '@labels'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_397', createsData: false });
  let grocery = { entry: '', caps: [] as string[], said: '' };

  await test.step('1. Log in and open the QA Grocery company', async () => {
    await app.useCompany('QA Grocery');
  });

  await test.step("2. Open Reports and go to the Patient report under the inventory reports (screen route /patient/<type>); in a non-chemist company it may be named with 'Customer'", async () => {
    grocery = await readCaptions(app, 'QA Grocery');
    if (!app.failed) expect(app.page.url(), 'the patient report route').toContain('/patient');
  });

  await test.step('3. Set the period to the current financial year and open the report', async () => {
    // done inside step 2 (readCaptions: Alt+D From 01-04 - today, then OK / Show)
    bc.guard(app);
  });

  await test.step('4. Read the report title, the filter / selection captions and the grid column headers', async () => {
    bc.guard(app);
    customerOnly(grocery, 'QA Grocery');
    expect(test.info().errors, "QA Grocery: every 'Patient' caption reads 'Customer'").toHaveLength(0);
  });

  await test.step('5. Press Esc to close', async () => {
    await app.press('Escape', { note: 'Esc' });
    await app.sleep(1.5);
    await os.home(app);
  });

  await test.step('6. Repeat in QA Billing General', async () => {
    const billing = await readCaptions(app, 'QA Billing General');
    bc.guard(app);
    customerOnly(billing, 'QA Billing General');
    expect(test.info().errors, "QA Billing General: every 'Patient' caption reads 'Customer'").toHaveLength(0);
    await os.home(app);
  });

  await test.step('7. Optional: open the same report in QA Chemist and read the captions', async () => {
    const chem = await readCaptions(app, 'QA Chemist');
    bc.guard(app);
    expect.soft(chem.entry, "QA Chemist: the report's name reads 'Patient'").toMatch(/patient/i);
    expect.soft(chem.caps.some((c) => /patient/i.test(c)), "QA Chemist: the captions read 'Patient'").toBe(true);
    expect.soft(chem.said, 'QA Chemist: the report opens without an error').not.toMatch(ERROR_TOAST);
    expect(test.info().errors, "QA Chemist: the captions read 'Patient'").toHaveLength(0);
    await os.home(app);
  });
});
