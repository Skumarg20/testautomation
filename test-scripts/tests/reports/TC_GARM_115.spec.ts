// TC_GARM_115: Parameter columns of the stock report are named after the group's parameters   (P2)
// Source: test-cases/trades/trade_garment.yaml (draft, no robot steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Test data: none is made: the case reads only the column headers of group QA_Garment (sheet data: Design, Size, Color).
// QUESTION: the sheet names the group QA_Garment, but the live QA Garment data (sales/TC_GARM_071, passed) has QA_Shirt in
// group 'Garment' = Design / Color / Size. The sheet's group and its order Design, Size, Color are asserted; a missing
// QA_Garment group BLOCKS the case (test data missing).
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

const CO = 'QA Garment';
const GROUP = 'QA_Garment';
const PARAM_REPORT = 'Stock Summary Parameter wise';

test("Parameter columns of the stock report are named after the group's parameters",
  { tag: ['@TC_GARM_115', '@p2', '@reports', '@stock-parameter'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_115', createsData: false });
  let g: osr.Grid = { heads: [], rows: [] };

  await test.step('1. Log in and open company QA Garment', async () => {
    await app.useCompany(CO);
  });

  await test.step("2. Click Report - the 'Combined Report' window opens", async () => {
    await combinedReport(app);
  });

  await test.step("3. Under the Inventory report head click 'Stock Summary Parameter wise' (route report/stock-parameter)", async () => {
    await reportEntry(app, PARAM_REPORT);
    if (!app.failed) expect(app.page.url(), 'the Stock Summary Parameter wise report is open').toContain('stock-parameter');
  });

  await test.step('4. Choose group QA_Garment', async () => {
    await choose(app, GROUP, 'Group');
    await show(app);
  });

  await test.step('5. Read the column headers', async () => {
    g = await readReport(app, `Stock Summary Parameter wise, group ${GROUP}`);
    await app.screenshot('TC_GARM_115');
    bc.guard(app);
    const at = (name: string) => g.heads.findIndex((h) => h.trim().toLowerCase() === name.toLowerCase());
    const [d, s, c] = [at('Design'), at('Size'), at('Color')];
    expect.soft(d, 'a parameter column is titled Design').toBeGreaterThanOrEqual(0);
    expect.soft(s, 'a parameter column is titled Size').toBeGreaterThanOrEqual(0);
    expect.soft(c, 'a parameter column is titled Color').toBeGreaterThanOrEqual(0);
    expect.soft(d < s && s < c, `parameter columns follow the group's order Design, Size, Color (found at ${d}, ${s}, ${c})`).toBe(true);
    expect.soft(g.heads.filter((h) => /^attribute\s*\d/i.test(h.trim())), 'no header reads Attribute1 / Attribute2 / Attribute3').toEqual([]);
    expect(test.info().errors, 'parameter columns are named after the group, in its order').toHaveLength(0);
    await os.home(app);
  });
});
