/**
 * Cost Centre steps (sheet "D:\cost centre test cases-1.xlsx", specs TC_CCM_* and TC_CCG_*; written 28-Dec-2026).
 *
 * Code read first (local margbookscoreapi clone 09-Dec-2026 + code KB of newmarg-webangular20):
 *  - masters: one list screen for both masters, routes /mstr/costcentregroup and /mstr/costcentre
 *    (costcentre.master.component.ts); one popup AddCostCentreMasterComponent (add.costcentre.master.component.ts):
 *    group: #txtCcName (maxlength 60), #selCcGroup Under Group ('Primary (no parent)'), Description (maxlength 150),
 *    Status (Active/Inactive); centre: #txtCcName, #selCcGroup ('Select Cost Centre Group'), Status;
 *    F10 #btn-Save, F9 #btn-Clear, Esc #btn-Close, X #btn-x. Messages (client save() and StringResource.cs:4592-4640):
 *    'Cost Centre Group name is required!', 'Cost Centre name is required!', 'Select a Cost Centre Group!',
 *    'Cost Centre Group already exists!', 'Cost Centre already exists!', ... (see MSG).
 *  - list grid: ag-grid #costCentreGrid, columns name / cus_CostCentreCount (group) or cus_UnderGroupName (centre) /
 *    cus_StatusText, Action: #Grideditbtn<linkid>, #Griddeletetbtn<linkid>; #SearchBox; centre list has
 *    'Filter by Cost Centre Group' select.
 *  - API (gateway, same headers as the app's own calls): GET CostCentreGroup/List, GET CostCentre/List?groupLinkid=,
 *    POST CostCentre/LedgerConfig [ids], GET CostCentre/VoucherAllocation?voucherLinkid=, GET CostCentre/ReportSummary,
 *    ReportDetail, ReportLedgers, TrialBalance (FromDate/ToDate yyyy-MM-dd, GroupLinkid, CentreLinkid, LedgerLinkid).
 *  - ledger: 'Cost Centre Applicable' select#ddlCostCentreApplicable (Indirect/Direct Expenses/Incomes only), then
 *    'Preallocate'; Preallocate = Yes opens 'Define % by Cost Centre Group - <ledger>' (each switched-on group must
 *    total 100.00 %; F10 Submit).
 *  - Payment voucher: Enter in the Dr amount of an eligible line opens 'Cost Centre Allocation - <ledger>'
 *    (group toggle buttons, a tab per group, rows Cost Centre / % / Amount, Add Row, Split equally, Allocated /
 *    Pending, F10 Submit); the grid has an 'Allocation' column (% Allocate / % Edit Allocation / % Re-allocate).
 * The live app is the last word on selectors: every selector below was seen live on 28-Dec-2026 unless it says not.
 * The copied API headers carry the sign-in token: kept in memory only, never logged.
 */
import { expect } from '@playwright/test';
import type { BrowserContext } from '@playwright/test';
import type { App } from './app';
import * as os from './outstandingSteps';
import { gatewayBase, isGatewayCall } from './envHosts';
import * as om from './outstandingMoreSteps';

export const MODAL = 'ngb-modal-window';
export const LAST = '(//ngb-modal-window)[last()]';

// ------------------------------------------------------------------------------------------------ test data
/** Key test data of the sheet (section 10), fixed QA names so reruns reuse them. */
export const DEPT = 'QA_CC_Department';
export const ZONE = 'QA_CC_Zone';
export const DEPT_CENTRES = ['R&D', 'Accounts', 'Support', 'Product Divisions', 'Store'];
export const ZONE_CENTRES = ['East', 'North', 'South', 'West'];
/** Sheet: Department allocation of INR 20,00,000 = 6,00,000; 1,50,000; 3,00,000; 6,00,000; 3,50,000. */
export const DEPT_AMOUNTS = [600000, 150000, 300000, 600000, 350000];
/** The same as percentages (the preallocated ledger's defaults). */
export const DEPT_PCTS = [30, 7.5, 15, 30, 17.5];
/** Zone: "a separate valid allocation totaling INR 20,00,000". */
export const ZONE_AMOUNTS = [500000, 500000, 500000, 500000];
export const AMOUNT = 2000000;
/** Ledger with Cost Centre Applicable = Yes, Preallocate = No (manual allocation). */
export const LEDGER_MANUAL = 'QA_CC_Salary_Expense';
/** Ledger with Applicable = Yes, Preallocate = Yes, Department defaults DEPT_PCTS. */
export const LEDGER_PRE = 'QA_CC_Salary_Prealloc';
/** Ledger with Applicable = No. */
export const LEDGER_NOCC = 'QA_CC_Rent_NoCC';
export const EXPENSE_GROUP = 'Indirect Expenses';

export const MSG = {
  groupRequired: 'Cost Centre Group name is required!',
  centreRequired: 'Cost Centre name is required!',
  selectGroup: 'Select a Cost Centre Group!',
  groupExists: 'Cost Centre Group already exists!',
  centreExists: 'Cost Centre already exists!',
  circular: 'A Cost Centre Group cannot be placed under itself or under one of its own sub-groups!',
  groupHasChildren: 'This Cost Centre Group has sub-groups and cannot be deleted.',
  groupHasCentres: 'This Cost Centre Group has Cost Centres and cannot be deleted.',
  allocationRequired: 'Allocate every Cost Centre ledger line before saving the voucher.',
  allocationTotal: 'The Cost Centre allocation of each selected group must add up to the line amount!',
  preallocTotal: 'The percentages of each selected Cost Centre Group must total 100.00!',
  serverError: 'Server side error occured',
};

export const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
export const norm = (s: string) => String(s ?? '').replace(/\s+/g, ' ').trim();
export const money = (s: string | number | undefined | null): number => {
  const m = String(s ?? '').replace(/,/g, '').match(/-?\d+(\.\d+)?/);
  return m ? parseFloat(m[0]) : NaN;
};
/** yyyy-MM-dd of today (+days). */
export function ymd(days = 0): string {
  const d = new Date(Date.now() + days * 86400000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
/** Financial year of the QA company (01-04-2026 .. 31-03-2027, seen live). */
export const FY_FROM = '2026-04-01';
export const FY_TO = '2027-03-31';

// ------------------------------------------------------------------------------------------------ messages
export type Note = { kind: string; text: string };
/**
 * Toasts (.notifier__notification) shown from now on, with their kind. textContent, not innerText: the toast CSS
 * capitalises every word ('Cost Centre Group Name Is Required!' on screen, live 28-Dec-2026) while the app's text is
 * 'Cost Centre Group name is required!'.
 */
export function watchNotes(app: App): () => Promise<Note[]> {
  const page = app.page;
  const armed = page.evaluate(() => {
    const w = window as unknown as { __ccN?: { kind: string; text: string }[]; __ccO?: MutationObserver };
    document.querySelectorAll('.notifier__notification').forEach((e) => e.setAttribute('data-ccold', '1'));
    w.__ccN = [];
    w.__ccO?.disconnect();
    const grab = () => document.querySelectorAll('.notifier__notification:not([data-ccold])').forEach((e) => {
      const text = ((e as HTMLElement).textContent || '').replace(/\s+/g, ' ').trim();
      const kind = (/notifier__notification--(\w+)/.exec(String(e.className)) || [])[1] || '';
      if (text && !w.__ccN!.some((x) => x.text === text)) w.__ccN!.push({ kind, text });
    });
    w.__ccO = new MutationObserver(grab);
    w.__ccO.observe(document.body, { childList: true, subtree: true });
  }).catch(() => undefined);
  return async () => {
    await armed;
    return (await page.evaluate(() => (window as unknown as { __ccN?: { kind: string; text: string }[] }).__ccN || []).catch(() => [])) as Note[];
  };
}
export const notesText = (n: Note[]) => n.map((x) => `[${x.kind}] ${x.text}`).join(' | ');
/** Wait until a toast came (or `ms` passed); a little more time for a second one. */
export async function waitNotes(app: App, read: () => Promise<Note[]>, ms = 8000, re?: RegExp): Promise<Note[]> {
  for (let t = 0; t < ms; t += 250) {
    const n = await read();
    if (n.length && (!re || n.some((x) => re.test(x.text)))) break;
    await app.page.waitForTimeout(250);
  }
  await app.page.waitForTimeout(600);
  return read();
}
/** Text of every open window, newest first (textContent: the real text). */
export async function windowsText(app: App): Promise<string> {
  const ms = app.page.locator(`${MODAL}:visible`);
  const n = await ms.count().catch(() => 0);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(norm((await ms.nth(i).evaluate((e) => (e as HTMLElement).innerText).catch(() => '')) || ''));
  return out.join(' || ');
}
export const modalCount = (app: App) => app.page.locator(`${MODAL}:visible`).count();

// ------------------------------------------------------------------------------------------------ API (read-only checks)
const HDR = new WeakMap<BrowserContext, Record<string, string>>();
const GW = new WeakMap<BrowserContext, string>();
const WATCHED = new WeakSet<BrowserContext>();
const SKIP = new Set(['content-length', 'host', 'connection', 'accept-encoding', 'cookie', 'origin', 'sec-fetch-site', 'sec-fetch-mode', 'sec-fetch-dest']);

/** Remember the headers of the app's own gateway calls (call once at the start of a test, before useCompany). */
export function watchApi(app: App): void {
  const ctx = app.page.context();
  if (WATCHED.has(ctx)) return;
  WATCHED.add(ctx);
  ctx.on('request', (req) => {
    try {
      if (!['xhr', 'fetch'].includes(req.resourceType())) return;
      const base = gatewayBase(req.url());             // the environment's own gateway (lib/envHosts.ts)
      if (!base) return;
      const h = req.headers();
      if (!('complinkid' in h) || !('authorization' in h)) return;
      const keep: Record<string, string> = {};
      for (const [k, v] of Object.entries(h)) if (!SKIP.has(k.toLowerCase()) && !k.startsWith(':')) keep[k] = v;
      HDR.set(ctx, keep);
      GW.set(ctx, base);
    } catch { /* ignore */ }
  });
}

type ApiRes<T> = { Data?: T; status?: { status?: unknown; message?: string; Message?: string } };
/** One gateway call with the app's own headers; returns the parsed JSON. */
export async function api<T = unknown>(app: App, method: 'GET' | 'POST', pathQ: string, body?: unknown): Promise<ApiRes<T>> {
  const ctx = app.page.context();
  let hdr = HDR.get(ctx);
  let gw = GW.get(ctx);
  if (!hdr || !gw) {
    // no gateway call seen yet: open a screen that makes one
    await app.goto('/mstr/costcentregroup', { note: 'Open a Cost Centre screen (the app makes its first API call)' });
    await app.sleep(3);
    hdr = HDR.get(ctx);
    gw = GW.get(ctx);
  }
  if (!hdr || !gw) throw new Error('No gateway call of the app was seen: the API headers are unknown');
  const url = `${gw}/${pathQ}`;
  const resp = method === 'GET'
    ? await app.page.request.get(url, { headers: hdr, timeout: 60000 })
    : await app.page.request.post(url, { headers: { ...hdr, 'content-type': 'application/json' }, data: JSON.stringify(body ?? {}), timeout: 60000 });
  const txt = await resp.text();
  try { return JSON.parse(txt) as ApiRes<T>; } catch { return { status: { status: resp.status(), message: txt.slice(0, 300) } }; }
}

export type Group = { linkid: number; GroupName: string; UnderCostCentreGroupLinkID: number; Description: string; Status: number; cus_UnderGroupName?: string; cus_CostCentreCount?: number };
export type Centre = { linkid: number; CostCentreName: string; UnderCostCentreGroupLinkID: number; Status: number; cus_UnderGroupName?: string };
export async function apiGroups(app: App): Promise<Group[]> { return ((await api<Group[]>(app, 'GET', 'CostCentreGroup/List?isShowLoader=false')).Data ?? []) as Group[]; }
export async function apiCentres(app: App, groupLinkid = 0): Promise<Centre[]> {
  return ((await api<Centre[]>(app, 'GET', `CostCentre/List?groupLinkid=${groupLinkid}&isShowLoader=false`)).Data ?? []) as Centre[];
}
export const groupByName = async (app: App, name: string) => (await apiGroups(app)).find((g) => g.GroupName === name);
export const centreByName = async (app: App, name: string) => (await apiCentres(app)).find((c) => c.CostCentreName === name);

export type LedgerOpt = { LedgerLinkid: number; LedgerName: string };
/** Ledgers with Cost Centre Applicable = 1 in an eligible account group (report filter list). */
export async function apiCcLedgers(app: App): Promise<LedgerOpt[]> { return ((await api<LedgerOpt[]>(app, 'GET', 'CostCentre/ReportLedgers?isShowLoader=false')).Data ?? []) as LedgerOpt[]; }
export type LedgerCfg = { ledgerLinkid: number; CostCentreApplicable: number; Preallocate: number; eligible: boolean; defaults: { costCentreGroupLinkid: number; costCentreLinkid: number; allocationPer: number }[] };
export async function apiLedgerConfig(app: App, ids: number[]): Promise<LedgerCfg[]> { return ((await api<LedgerCfg[]>(app, 'POST', 'CostCentre/LedgerConfig?isShowLoader=false', ids)).Data ?? []) as LedgerCfg[]; }
export type AllocItem = { accountingLinkid: number; costCentreGroupLinkid: number; costCentreLinkid: number; amountpercent: number; amount: number };
export async function apiVoucherAllocation(app: App, voucherLinkid: number): Promise<AllocItem[]> {
  return ((await api<AllocItem[]>(app, 'GET', `CostCentre/VoucherAllocation?voucherLinkid=${voucherLinkid}&isShowLoader=false`)).Data ?? []) as AllocItem[];
}
export type SummaryRow = { GroupLinkid: number; GroupName: string; CentreLinkid: number; CentreName: string; VoucherCount: number; Amount: number };
export type Summary = { Rows: SummaryRow[]; Groups: { GroupLinkid: number; GroupName: string; LineTotal: number; Allocated: number; Unallocated: number }[] };
const q = (o: Record<string, string | number | undefined>) => Object.entries(o).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&');
export async function apiSummary(app: App, f: { from?: string; to?: string; group?: number; centre?: number; ledger?: number } = {}): Promise<ApiRes<Summary>> {
  return api<Summary>(app, 'GET', `CostCentre/ReportSummary?${q({ FromDate: f.from ?? FY_FROM, ToDate: f.to ?? FY_TO, GroupLinkid: f.group ?? 0, CentreLinkid: f.centre ?? 0, LedgerLinkid: f.ledger ?? 0 })}&isShowLoader=false`);
}
export type DetailRow = { VoucherLinkid: number; VoucherNo: string; EntryDate: string; LedgerLinkid: number; LedgerName: string; GroupName: string; CentreName: string; LineAmount: number; Amount: number; Percent: number };
export async function apiDetail(app: App, f: { from?: string; to?: string; centre: number; ledger?: number; group?: number }): Promise<ApiRes<{ Rows: DetailRow[]; Truncated: boolean }>> {
  return api(app, 'GET', `CostCentre/ReportDetail?${q({ FromDate: f.from ?? FY_FROM, ToDate: f.to ?? FY_TO, GroupLinkid: f.group ?? 0, CentreLinkid: f.centre, LedgerLinkid: f.ledger ?? 0 })}&isShowLoader=false`);
}
export type TbRow = { LedgerLinkid: number; LedgerName: string; OpeningDr: number; OpeningCr: number; PeriodDr: number; PeriodCr: number; ClosingDr: number; ClosingCr: number };
export type Tb = { Rows: TbRow[]; TotalOpeningDr: number; TotalOpeningCr: number; TotalPeriodDr: number; TotalPeriodCr: number; TotalClosingDr: number; TotalClosingCr: number };
export async function apiTrialBalance(app: App, f: { from?: string; to?: string; group: number; centre?: number; search?: string }): Promise<ApiRes<Tb>> {
  return api<Tb>(app, 'GET', `CostCentre/TrialBalance?${q({ FromDate: f.from ?? FY_FROM, ToDate: f.to ?? FY_TO, GroupLinkid: f.group, CentreLinkid: f.centre ?? 0, LedgerSearch: f.search })}&isShowLoader=false`);
}

// ------------------------------------------------------------------------------------------------ setting
export const COMPANY = 'QA GST Billing General';
/** API watcher + the QA company (tools/pool-run.mjs reads the default `name = COMPANY` to pick the company lock). */
export async function enterCompany(app: App, name = COMPANY) {
  watchApi(app);
  await app.useCompany(name);
}
/** enterCompany + Cost Centre Management = Yes (the fixture puts the old value back after the test). */
export async function start(app: App): Promise<void> {
  await enterCompany(app);
  await ccOn(app);
}
/** Cost Centre Management = Yes (precondition; the fixture puts the old value back after the test). */
export async function ccOn(app: App): Promise<void> {
  await app.ensureSetting('Cost Centre Management = Yes');
}

// ------------------------------------------------------------------------------------------------ masters: screens
export type Kind = 'group' | 'centre';
const LIST_URL: Record<Kind, string> = { group: '/mstr/costcentregroup', centre: '/mstr/costcentre' };
export const LIST_TITLE: Record<Kind, string> = { group: 'Cost Centre Group List', centre: 'Cost Centre List' };
export const CREATE_TITLE: Record<Kind, string> = { group: 'Create Cost Centre Group', centre: 'Create Cost Centre' };
export const NAME = `${MODAL} #txtCcName`;
export const UNDER = `${MODAL} #selCcGroup`;
export const DESC = `xpath=${LAST}//label[normalize-space()="Description"]/following::input[1]`;
export const STATUS = `xpath=${LAST}//label[normalize-space()="Status"]/following::select[1]`;
export const SEARCH = 'input#SearchBox[placeholder="Search here.."]';
export const GROUP_FILTER = 'select[aria-label="Filter by Cost Centre Group"]';
/** A list row whose name cell is exactly `n`. */
export const row = (n: string) => `//div[@role="row"][@row-index][.//div[@col-id="name"][normalize-space()="${n}"]][not(ancestor::ngb-modal-window)]`;

/** Dashboard -> the master list (by its URL, as the menu entry opens it). */
export async function openList(app: App, kind: Kind): Promise<void> {
  await os.home(app);
  await app.goto(LIST_URL[kind], { note: `Open ${LIST_TITLE[kind]}` });
  await app.waitText(LIST_TITLE[kind]);
  await app.sleep(2);
}

/** Side menu search 'Cost Centre' -> 'Master / Accounts Master / Cost Centre / <page>' (TC_CMAS_050 path, live). */
export const MENU_ENTRY = (page: string) => `Master / Accounts Master / Cost Centre / ${page}`;
export async function menuEntries(app: App): Promise<string[]> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Cost Centre', { insideModal: true, note: 'Menu search: Cost Centre' });
  await app.sleep(2);
  const got = await app.page.locator('xpath=//p[contains(normalize-space(),"Cost Centre")]').evaluateAll((es) => es
    .filter((e) => (e as HTMLElement).getClientRects().length > 0).map((e) => ((e as HTMLElement).textContent || '').replace(/\s+/g, ' ').trim()));
  // the menu search is a 'Search All' window (menupopup); Esc only clears its search box (run b2, TC_CCM_002): close it with its x
  await app.click('ngb-modal-window menupopup button.close >> visible=true', { insideModal: true, note: "Close 'Search All' (x)" });
  await app.sleep(0.8);
  return got;
}
export async function openFromMenu(app: App, page: 'Cost Centre Group' | 'Cost Centre Master'): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Cost Centre', { insideModal: true, note: 'Menu search: Cost Centre' });
  await app.sleep(2);
  await app.click(`xpath=//p[normalize-space()="${MENU_ENTRY(page)}"]`, { insideModal: true, note: MENU_ENTRY(page) });
  await app.waitText(page === 'Cost Centre Group' ? LIST_TITLE.group : LIST_TITLE.centre);
  await app.sleep(2);
}

/** F2 on the list -> the Create popup. */
export async function openCreate(app: App, kind: Kind): Promise<void> {
  await app.press('F2', { note: 'Create (F2)' });
  await app.waitText(CREATE_TITLE[kind]);
  await app.sleep(1);
}

export async function search(app: App, text: string): Promise<void> {
  await app.fill(SEARCH, text, { note: `Search ${text || '(empty)'}` });
  await app.sleep(1.5);
}

export type ListRow = Record<string, string>;
/** Every row of the open list, cells by column id (name, cus_CostCentreCount / cus_UnderGroupName, cus_StatusText). */
export async function listRows(app: App): Promise<ListRow[]> {
  return app.page.evaluate(() => [...document.querySelectorAll('#costCentreGrid .ag-body-container [role=row][row-index]')]
    .map((r) => {
      const o: Record<string, string> = {};
      r.querySelectorAll('[role=gridcell][col-id]').forEach((c) => { o[c.getAttribute('col-id') || ''] = ((c as HTMLElement).textContent || '').replace(/\s+/g, ' ').trim(); });
      // a sub-group is drawn under its parent as '└ name' (live 28-Dec-2026): name = the bare name, tree = as shown
      o.tree = o.name ?? '';
      o.name = (o.name ?? '').replace(/^[\u2514\s]+/, '');
      return o;
    }));
}
export async function listRow(app: App, name: string): Promise<ListRow | undefined> {
  return (await listRows(app)).find((r) => r.name === name);
}

/** Fill the open popup; only the fields given are touched. */
export async function fillPopup(app: App, f: { name?: string; under?: string; desc?: string; status?: 'Active' | 'Inactive' }): Promise<void> {
  if (f.name !== undefined) await app.fill(NAME, f.name, { insideModal: true, note: `Name ${f.name || '(empty)'}` });
  if (f.under !== undefined) {
    // a sub-group is offered indented under its parent (run b2, TC_CCG_035): pick the option whose bare text is the name
    const opt = (await options(app, UNDER, true)).map((o) => o.trim()).find((o) => bare(o) === f.under) ?? f.under;
    await app.select(UNDER, opt, { insideModal: true, note: `Under Group ${f.under}` });
  }
  if (f.desc !== undefined) await app.fill(DESC, f.desc, { insideModal: true, note: `Description (${f.desc.length} chars)` });
  if (f.status !== undefined) await app.select(STATUS, f.status, { insideModal: true, note: `Status ${f.status}` });
}

export type SaveOut = { notes: Note[]; text: string; closed: boolean };
/** F10 (or the Save button) on the open popup; the toasts that came, and whether the popup closed. */
export async function savePopup(app: App, how: 'F10' | 'click' | 'Enter' = 'F10'): Promise<SaveOut> {
  const read = watchNotes(app);
  const before = await modalCount(app);
  if (how === 'F10') await app.press('F10', { target: NAME, note: 'F10 Save' });
  else if (how === 'click') await app.click(`${MODAL} #btn-Save`, { insideModal: true, note: 'Save button' });
  else await app.press('Enter', { target: `${MODAL} #btn-Save`, note: 'Enter on Save' });
  const notes = await waitNotes(app, read, 8000);
  await app.sleep(0.8);
  const closed = (await modalCount(app)) < before;
  return { notes, text: notesText(notes), closed };
}

/** Close the open popup with Esc / X / Close (answers Yes when it asks). */
// close() of the popup (add.costcentre.master.component.ts:146): Modify or an untouched form closes at once; a filled Create
// form asks "Are you sure you want to close?" (#btnYes), answered Yes here.
// Live 28-Dec-2026 (TC_CCM_010 / 012): on a filled Create form Esc closed nothing and asked nothing; with `fallback` (default)
// the Close button is clicked then. Cases that test Esc / X / Close themselves pass fallback = false.
const YES_BTN = `${MODAL} #btnYes >> visible=true`;
async function answerYes(app: App, ms: number): Promise<boolean> {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await app.page.locator(YES_BTN).count()) {
      await app.click(YES_BTN, { insideModal: true, note: 'Yes (Are you sure you want to close?)' });
      await app.sleep(0.8);
      return true;
    }
    await app.page.waitForTimeout(250);
  }
  return false;
}
export async function closePopup(app: App, how: 'Escape' | 'x' | 'button' = 'Escape', fallback = true): Promise<void> {
  const before = await modalCount(app);
  if (how === 'Escape') await app.press('Escape', { note: 'Esc (Close)' });
  else if (how === 'x') await app.click(`${MODAL} #btn-x`, { insideModal: true, note: 'X (close icon)' });
  else await app.click(`${MODAL} #btn-Close`, { insideModal: true, note: 'Close button' });
  await answerYes(app, 2500);
  if (fallback && before > 0 && (await modalCount(app)) >= before && (await visible(app, `${MODAL} #btn-Close`))) {
    await app.note(`${how} left the popup open: Close button`);
    await app.click(`${MODAL} #btn-Close >> visible=true`, { insideModal: true, note: 'Close button' });
    await answerYes(app, 2500);
  }
  await app.sleep(0.5);
}

/** Options of a <select> (text). */
/** Option text without the tree marks a sub-group is drawn with ('└', '─', nbsp, leading dashes / dots). */
export const bare = (t: string) => String(t ?? '').replace(/^[\s\u00a0\u2500-\u257f.\-–>|]+/, '').trim();
/** Option texts of a <select>; tree marks of sub-groups removed unless raw. */
export async function options(app: App, sel: string, raw = false): Promise<string[]> {
  const t = await app.page.locator(sel).first().evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => o.text));
  return t.map((x) => (raw ? x : bare(x)));
}
export async function selected(app: App, sel: string): Promise<string> {
  return bare(await app.page.locator(sel).first().evaluate((e) => { const s = e as HTMLSelectElement; return s.options[s.selectedIndex]?.text ?? ''; }));
}
/** Close every Cost Centre popup still open (cleanup): Close button, Yes when asked; then Esc for anything else. */
export async function closeAny(app: App): Promise<void> {
  for (let i = 0; i < 4 && (await modalCount(app)); i++) {
    if (await visible(app, `${MODAL} #btn-Close`)) await closePopup(app, 'button');
    else if (await visible(app, `xpath=${POP}`)) await allocEsc(app);
    else break;
  }
}
export async function value(app: App, sel: string): Promise<string> {
  return app.page.locator(sel).first().inputValue();
}

/** Create a group through the popup; returns what the app said. */
export async function createGroup(app: App, g: { name: string; under?: string; desc?: string; status?: 'Active' | 'Inactive' }): Promise<SaveOut> {
  await openList(app, 'group');
  await openCreate(app, 'group');
  await fillPopup(app, g);
  const out = await savePopup(app);
  if (!out.closed) await closePopup(app);
  return out;
}
/** Create a Cost Centre through the popup; returns what the app said. */
export async function createCentre(app: App, c: { name: string; group: string; status?: 'Active' | 'Inactive' }): Promise<SaveOut> {
  await openList(app, 'centre');
  await openCreate(app, 'centre');
  await fillPopup(app, { name: c.name, under: c.group, status: c.status });
  const out = await savePopup(app);
  if (!out.closed) await closePopup(app);
  return out;
}

/** Ensure-step: the group exists (made when absent) and is Active; returns its linkid. */
export async function ensureGroup(app: App, name: string, under?: string): Promise<number> {
  let g = await groupByName(app, name);
  if (!g) {
    const out = await createGroup(app, { name, under });
    halt(app);
    await app.note(`precondition: Cost Centre Group ${name} created (${out.text})`);
    g = await groupByName(app, name);
  } else if (g.Status !== 1) {
    await editRecord(app, 'group', name, { status: 'Active' });
    g = await groupByName(app, name);
  }
  expect(g, `precondition: Cost Centre Group ${name} exists`).toBeTruthy();
  return g!.linkid;
}
/** Ensure-step: the Cost Centre exists (made when absent) under `group`, Active. */
export async function ensureCentre(app: App, name: string, group: string): Promise<number> {
  let c = await centreByName(app, name);
  if (!c) {
    const out = await createCentre(app, { name, group });
    halt(app);
    await app.note(`precondition: Cost Centre ${name} (${group}) created (${out.text})`);
    c = await centreByName(app, name);
  } else if (c.Status !== 1) {
    await editRecord(app, 'centre', name, { status: 'Active' });
    c = await centreByName(app, name);
  }
  expect(c, `precondition: Cost Centre ${name} exists`).toBeTruthy();
  return c!.linkid;
}
/** Ensure-step: the sheet's key data - QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and
 *  QA_CC_Zone (East, North, South, West). Returns the linkids by name. */
export async function ensureKeyData(app: App, zone = true): Promise<Record<string, number>> {
  const ids: Record<string, number> = {};
  ids[DEPT] = await ensureGroup(app, DEPT);
  for (const c of DEPT_CENTRES) ids[c] = await ensureCentre(app, c, DEPT);
  if (zone) {
    ids[ZONE] = await ensureGroup(app, ZONE);
    for (const c of ZONE_CENTRES) ids[c] = await ensureCentre(app, c, ZONE);
  }
  return ids;
}

/** Open the Modify popup of the list row `name` (its edit icon). */
export async function openEdit(app: App, kind: Kind, name: string): Promise<void> {
  await openList(app, kind);
  await search(app, name);
  const id = kind === 'group' ? (await groupByName(app, name))?.linkid : (await centreByName(app, name))?.linkid;
  if (id) await app.click(`#Grideditbtn${id}`, { note: `Edit ${name}` });
  else await app.click(`xpath=(${row(name)})[1]//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${name}` });
  await app.sleep(1.5);
}
/** Modify a record through its popup; returns what the app said. */
export async function editRecord(app: App, kind: Kind, name: string, f: { name?: string; under?: string; desc?: string; status?: 'Active' | 'Inactive' }): Promise<SaveOut> {
  await openEdit(app, kind, name);
  await fillPopup(app, f);
  const out = await savePopup(app);
  if (!out.closed) await closePopup(app);
  return out;
}
/** Delete the list row `name` (its delete icon, Yes); returns what the app said ('' when it is not listed). */
export async function deleteRecord(app: App, kind: Kind, name: string): Promise<string> {
  await openList(app, kind);
  await search(app, name);
  const id = kind === 'group' ? (await groupByName(app, name))?.linkid : (await centreByName(app, name))?.linkid;
  if (!id) return '';
  const read = watchNotes(app);
  await app.click(`#Griddeletetbtn${id}`, { note: `Delete ${name}` });
  await app.sleep(1);
  const ask = await windowsText(app);
  await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, note: 'Yes, delete' });
  const notes = await waitNotes(app, read, 8000);
  await app.sleep(1);
  const after = await windowsText(app);
  await app.click(`${MODAL} #btnOk >> visible=true`, { optional: true, insideModal: true, note: 'OK (when a message window is open)' });
  return norm(`${ask} => ${notesText(notes)} ${after}`);
}

// ------------------------------------------------------------------------------------------------ ledger master
/** The select right after the label matching `re` on the open ledger form ('' when absent). */
export async function selectByLabel(app: App, re: RegExp): Promise<string> {
  const id = await app.page.evaluate((src) => {
    const r = new RegExp(src, 'i');
    const vis = (e: Element) => (e as HTMLElement).getClientRects().length > 0;
    for (const l of [...document.querySelectorAll('label')].filter((e) => vis(e) && r.test((e as HTMLElement).textContent || ''))) {
      const f = l.getAttribute('for');
      if (f && document.getElementById(f)?.tagName === 'SELECT') return f;
      let n: Element | null = l;
      for (let up = 0; up < 4 && n; up++, n = n.parentElement) {
        const s = n.querySelector('select');
        if (s && vis(s)) { if (!s.id) s.id = 'qa_cc_' + Math.random().toString(36).slice(2, 8); return s.id; }
      }
    }
    return '';
  }, re.source);
  return id ? `select#${id}` : '';
}
export const CC_APPLICABLE = 'select#ddlCostCentreApplicable';

/** Ledger Master (Alt+L) -> search `name`; true when its row is listed. */
export async function ledgerListed(app: App, name: string): Promise<boolean> {
  await os.home(app);
  await app.press('Alt+L', { note: 'Ledger Master (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('input#SearchBox[placeholder="Search here.."]', name, { note: `Search ${name}` });
  // run b3 (TC_CCM_024/025): a ledger saved a moment ago was not in the list 2.5 s after a filled search; the search runs on
  // typed keys (lib/voucherListSteps.ts pickLedger), so it is typed again and waited for up to ~15 s
  const row = app.page.locator(`xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${name}"]]`);
  for (let round = 0; round < 2; round++) {
    for (let t = 0; t < 15 && !(await row.count()); t++) await app.page.waitForTimeout(500);
    if (await row.count()) return true;
    const box = app.page.locator('input#SearchBox[placeholder="Search here.."]').first();
    await box.fill('').catch(() => undefined);
    await box.click().catch(() => undefined);
    await app.page.keyboard.type(name, { delay: 60 });
  }
  return (await row.count()) > 0;
}

/** Ledger Master -> F2 -> Create Party: name + account group (the form stays open). */
export async function ledgerCreateForm(app: App, name: string, group = EXPENSE_GROUP): Promise<void> {
  await os.home(app);
  await app.press('Alt+L', { note: 'Ledger Master (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.press('F2', { note: 'Create (F2)' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { note: `Party Name ${name}` });
  await app.click('#drpAccountGroup');
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', group.slice(0, 12), { note: `Account Group ${group}` });
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a][normalize-space()="${group}"]`, { note: group });
  await app.sleep(2);
}

/** Ledger Master -> search -> open the ledger `name` in Modify (Enter / F3). */
export async function ledgerModifyForm(app: App, name: string): Promise<void> {
  expect(await ledgerListed(app, name), `ledger ${name} is listed`).toBe(true);
  // Enter on a Ledger Master row opens the ledger statement (probe 4, 28-Dec-2026): the row's edit icon opens Modify
  const idx = await app.page.locator(`xpath=(//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${name}"]])[1]`).getAttribute('row-index').catch(() => null);
  await app.click(`xpath=(//div[@role="row"][@row-index="${idx ?? '-1'}"]//button[starts-with(@id,"Grideditbtn")])[1]`, { note: `Edit ${name}` });
  await app.sleep(2.5);
  await app.waitText('Party Name');
  for (let t = 0; t < 20 && !(await app.page.locator('#txtlegername:visible').count()); t++) await app.page.waitForTimeout(500);
  await app.sleep(1.5);
}

/** Station / mobile when the form asks for them. */
export async function ledgerMandatories(app: App): Promise<void> {
  if (await app.page.locator('#ddlstation:visible').count()) {
    if (!(await app.page.locator('#ddlstation').inputValue().catch(() => ''))) {
      await app.click('#ddlstation');
      await app.fill('#ddlstation', 'Oth', { note: 'Station' });
      await app.sleep(1.5);
      await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { note: 'Station Others' });
    }
  }
  if (await app.page.locator('#txtMobile:visible').count()) {
    if (!(await app.page.locator('#txtMobile').inputValue().catch(() => ''))) {
      await app.fill('#txtMobile', `9${String(Date.now()).slice(-9)}`, { note: 'Mobile' });
    }
  }
}

/** F10 on the ledger form; what the app said (toasts + windows). */
export async function ledgerSave(app: App): Promise<string> {
  const read = watchNotes(app);
  await app.press('F10', { target: '#txtlegername', note: 'Save the ledger (F10)' });
  const notes = await waitNotes(app, read, 10000);
  return norm(`${notesText(notes)} ${await windowsText(app)}`);
}

// ------------------------------------------------------------------------------------------------ allocation popup
// Shared by the ledger 'Define % by Cost Centre Group' and the voucher 'Cost Centre Allocation' (live 28-Dec-2026):
// header 'Amount: 20,00,000.00'; 'Cost Centre Group' toggle buttons (aria-pressed); one tab per switched-on group
// (ul.nav-tabs, the label carries the group's pending amount); 'Allocated X   Pending Y' of the open tab; rows:
// select (Cost Centre) | input % | input Amount (not in the ledger window) | x; Add Row, Split equally; F10 Submit.
export const POP = `${LAST}//app-costcentre-allocation`;
export const POP_X = POP;
/** Is the allocation / Define % popup open? */
export async function allocOpen(app: App): Promise<boolean> {
  return (await app.page.locator(`xpath=${POP}`).count()) > 0 && /Cost Centre Allocation|Define %/i.test(await windowsText(app));
}
/** Group toggle buttons: name -> switched on. */
export async function allocToggles(app: App): Promise<Record<string, boolean>> {
  return app.page.locator(`xpath=${POP}//div[contains(@class,"border")][.//span[normalize-space()="Cost Centre Group"]]//button`).evaluateAll((bs) => {
    const o: Record<string, boolean> = {};
    for (const b of bs) o[((b as HTMLElement).textContent || '').replace(/\s+/g, ' ').trim()] = b.getAttribute('aria-pressed') === 'true';
    return o;
  });
}
/** Switch a group on / off (its toggle button). */
export async function allocToggle(app: App, group: string): Promise<void> {
  await app.click(`xpath=${POP}//div[contains(@class,"border")]//button[normalize-space()="${group}"]`, { insideModal: true, note: `Toggle group ${group}` });
  await app.sleep(0.8);
}
export async function allocGroupOn(app: App, group: string): Promise<void> {
  const t = await allocToggles(app);
  if (!t[group]) await allocToggle(app, group);
}
/** Open the tab of a switched-on group. */
export async function allocTab(app: App, group: string): Promise<void> {
  await app.click(`xpath=${POP}//ul[contains(@class,"nav-tabs")]//button[contains(normalize-space(),"${group}")]`, { insideModal: true, note: `Tab ${group}` });
  await app.sleep(0.6);
}
export type AllocRow = { centre: string; pct: number; amount: number; centreOptions: string[] };
/** Rows of the open tab. */
export async function allocRows(app: App): Promise<AllocRow[]> {
  return app.page.locator(`xpath=${POP}//table//tbody/tr`).evaluateAll((trs) => trs.map((tr) => {
    const sel = tr.querySelector('select') as HTMLSelectElement | null;
    const ins = [...tr.querySelectorAll('input')] as HTMLInputElement[];
    const n = (v: string | undefined) => (v === undefined || v === '' ? NaN : parseFloat(v));
    return {
      centre: sel ? (sel.options[sel.selectedIndex]?.text || '').trim() : '',
      pct: n(ins[0]?.value), amount: n(ins[1]?.value),
      centreOptions: sel ? [...sel.options].map((o) => o.text.trim()) : [],
    };
  }));
}
export type AllocState = { header: string; allocated: number; pending: number; tabs: string[]; activeTab: string; text: string };
/** Header amount, Allocated / Pending of the open tab, tab labels, the whole text (errors included). */
export async function allocState(app: App): Promise<AllocState> {
  const text = norm(await app.page.locator(`xpath=${POP}`).innerText().catch(() => ''));
  const ap = /Allocated\s+([\d,.-]+)\s+Pending\s+([\d,.-]+)/.exec(text);
  const tabs = await app.page.locator(`xpath=${POP}//ul[contains(@class,"nav-tabs")]//button`).allTextContents().catch(() => [] as string[]);
  const active = await app.page.locator(`xpath=${POP}//ul[contains(@class,"nav-tabs")]//button[contains(@class,"active")]`).textContent().catch(() => '');
  return {
    header: (/Amount:\s*([\d,.]+)/.exec(text) || [])[1] || '',
    allocated: ap ? money(ap[1]) : NaN, pending: ap ? money(ap[2]) : NaN,
    tabs: tabs.map(norm), activeTab: norm(active || ''), text,
  };
}
const rowSel = (i: number) => `xpath=(${POP}//table//tbody/tr)[${i + 1}]`;
/** Add Row until the open tab has `n` rows. */
export async function allocEnsureRows(app: App, n: number): Promise<void> {
  for (let k = 0; k < 10 && (await app.page.locator(`xpath=${POP}//table//tbody/tr`).count()) < n; k++) {
    await app.click(`xpath=${POP}//button[contains(normalize-space(),"Add Row")]`, { insideModal: true, note: 'Add Row' });
    await app.sleep(0.4);
  }
}
/** Set row i of the open tab: Cost Centre, then % or Amount (typed, then Tab). */
export async function allocSetRow(app: App, i: number, r: { centre?: string; pct?: number; amount?: number }): Promise<void> {
  await allocEnsureRows(app, i + 1);
  if (r.centre !== undefined) await app.select(`${rowSel(i)}//select`, r.centre, { insideModal: true, note: `Row ${i + 1}: ${r.centre}` });
  // live 28-Dec-2026 (probe 3): a plain fill + Tab takes the value (the box re-formats to 2 decimals and the other column is
  // worked out on Tab); app.fill's typing left the Define % window at 0.01 % (run b2, TC_CCM_003/004/005)
  const put = async (td: number, v: number, what: string) => {
    if (app.pendingFailure) return;
    const box = app.page.locator(`${rowSel(i)}/td[${td}]//input`).first();
    await box.fill(String(v));
    await box.press('Tab');
    await app.page.waitForTimeout(400);
    await app.note(`Row ${i + 1}: ${what} ${v} -> % ${await app.page.locator(`${rowSel(i)}/td[2]//input`).first().inputValue().catch(() => '?')}, amount ${await app.page.locator(`${rowSel(i)}/td[3]//input`).first().inputValue().catch(() => '-')}`);
  };
  if (r.pct !== undefined) await put(2, r.pct, '%');
  if (r.amount !== undefined) await put(3, r.amount, 'amount');
  await app.sleep(0.3);
}
/** Fill the open tab of `group` with rows [{centre, pct|amount}] (the group is switched on first). */
export async function allocFill(app: App, group: string, rows: { centre: string; pct?: number; amount?: number }[]): Promise<void> {
  await allocGroupOn(app, group);
  await allocTab(app, group);
  for (let i = 0; i < rows.length; i++) await allocSetRow(app, i, rows[i]);
}
export async function allocSplitEqually(app: App): Promise<void> {
  await app.click(`xpath=${POP}//button[contains(normalize-space(),"Split equally") or contains(normalize-space(),"Split Equally")]`, { insideModal: true, note: 'Split equally' });
  await app.sleep(0.5);
}
/** F10 Submit; closed = the popup went away; text = what it showed when it stayed open (its error). */
export async function allocSubmit(app: App, how: 'click' | 'F10' = 'click'): Promise<{ closed: boolean; text: string; notes: string }> {
  const read = watchNotes(app);
  if (how === 'click') await app.click(`xpath=${POP}//button[contains(normalize-space(),"Submit")]`, { insideModal: true, note: 'F10 Submit' });
  else await app.press('F10', { note: 'F10 Submit' });
  await app.sleep(1.5);
  const closed = (await app.page.locator(`xpath=//app-costcentre-allocation`).count()) === 0;
  return { closed, text: closed ? '' : (await allocState(app)).text, notes: notesText(await read()) };
}
/** Esc on the popup (keeps what the line had). */
/** Close the allocation / Define % window with its x (#btn-x). */
export async function allocClose(app: App): Promise<void> {
  await app.click(`xpath=${POP}//button[@id="btn-x"]`, { insideModal: true, note: 'x (close the allocation window)' });
  await app.sleep(1.2);
  await answerYes(app, 1500);
}
export async function allocEsc(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc (allocation popup)' });
  await app.sleep(1.2);
}

// ------------------------------------------------------------------------------------------------ ledger with cost centre
/** Preallocate select (shown when Applicable = Yes): select#ddlCostCentrePreallocate (live 28-Dec-2026). */
export const CC_PREALLOCATE = 'select#ddlCostCentrePreallocate';
export const visible = async (app: App, sel: string) => (await app.page.locator(`${sel} >> visible=true`).count()) > 0;

/**
 * Create a ledger under Indirect Expenses with the cost centre settings given; with defaults, Preallocate = Yes opens
 * 'Define % by Cost Centre Group' and the rows are typed there. Returns what the save said.
 */
export async function createLedger(app: App, name: string, o: { applicable: boolean; preallocate?: boolean; defaults?: { group: string; rows: { centre: string; pct: number }[] }[]; group?: string }): Promise<string> {
  await ledgerCreateForm(app, name, o.group ?? EXPENSE_GROUP);
  await app.select(CC_APPLICABLE, o.applicable ? 'Yes' : 'No', { note: `Cost Centre Applicable = ${o.applicable ? 'Yes' : 'No'}` });
  await app.sleep(1);
  if (o.applicable && o.preallocate) {
    await app.select(CC_PREALLOCATE, 'Yes', { note: 'Preallocate = Yes' });
    await app.sleep(1.5);
    if (o.defaults?.length) {
      for (const d of o.defaults) await allocFill(app, d.group, d.rows);
      const sub = await allocSubmit(app);
      expect(sub.closed, `Define % by Cost Centre Group is accepted (${sub.text})`).toBe(true);
    }
  }
  await ledgerMandatories(app);
  return ledgerSave(app);
}

/** Ensure-step: the three QA ledgers of the sheet (made when absent; settings checked through the API). */
export async function ensureLedgers(app: App, ids: Record<string, number>, o: { nocc?: boolean } = {}): Promise<Record<string, number>> {
  const want: [string, () => Promise<string>][] = [
    [LEDGER_MANUAL, () => createLedger(app, LEDGER_MANUAL, { applicable: true })],
    [LEDGER_PRE, () => createLedger(app, LEDGER_PRE, { applicable: true, preallocate: true, defaults: [{ group: DEPT, rows: DEPT_CENTRES.map((c, i) => ({ centre: c, pct: DEPT_PCTS[i] })) }] })],
  ];
  const out: Record<string, number> = {};
  for (const [name, make] of want) {
    let l = (await apiCcLedgers(app)).find((x) => x.LedgerName === name);
    if (!l) {
      // listed but switched off by another run? then it is fixed by hand in the form, else made
      if (await ledgerListed(app, name)) throw new Error(`ledger ${name} exists but is not a Cost Centre ledger: fix it or remove it`);
      const said = await make();
      halt(app);
      await app.note(`precondition: ledger ${name} created (${said})`);
      expect(said, `precondition: ledger ${name} saved`).toMatch(/saved successfully/i);
      await os.home(app);
      l = (await apiCcLedgers(app)).find((x) => x.LedgerName === name);
    }
    expect(l, `precondition: ledger ${name} takes part in Cost Centre allocation`).toBeTruthy();
    out[name] = l!.LedgerLinkid;
  }
  const cfg = await apiLedgerConfig(app, [out[LEDGER_PRE]]);
  const defs = cfg[0]?.defaults ?? [];
  const okDefaults = cfg[0]?.Preallocate === 1 && DEPT_CENTRES.every((c, i) => defs.some((d) => d.costCentreLinkid === ids[c] && Math.abs(d.allocationPer - DEPT_PCTS[i]) < 0.005));
  expect(okDefaults, `precondition: ${LEDGER_PRE} has Preallocate = Yes and the Department defaults ${DEPT_PCTS.join('/')} % (${JSON.stringify(cfg[0] ?? {})})`).toBe(true);
  if (o.nocc && !(await ledgerListed(app, LEDGER_NOCC))) {
    const said = await createLedger(app, LEDGER_NOCC, { applicable: false });
    await app.note(`precondition: ledger ${LEDGER_NOCC} created (${said})`);
    expect(said, `precondition: ledger ${LEDGER_NOCC} saved`).toMatch(/saved successfully/i);
  }
  await os.home(app);
  return out;
}

/** Ensure-step for the voucher cases: key data + the QA ledgers; ids of groups, centres and ledgers by name. */
export async function ensureAll(app: App, o: { nocc?: boolean } = {}): Promise<Record<string, number>> {
  const ids = await ensureKeyData(app);
  Object.assign(ids, await ensureLedgers(app, ids, o));
  return ids;
}

// ------------------------------------------------------------------------------------------------ payment voucher
export const LEDGER_CELL = (i: number) => `#txt-ledgerLinkID-${i}`;
export const AMOUNT_CELL = (i: number) => `#txt-drAmount-${i}`;
/** Payment Voucher List by its route (lib/voucherListSteps.ts LIST_URL, live 28-Dec-2026). Ctrl+F2 is not used: after a
 *  save the app keeps a new empty 'Payment 1' tab, and Ctrl+F2 then returns to that form instead of the list (run b3). */
export const PAYMENT_LIST_URL = '/transaction/voucher/payment/51';
export async function openPaymentList(app: App): Promise<void> {
  await os.home(app);
  await app.goto(PAYMENT_LIST_URL, { note: 'Accounting Trans. > Payment Voucher (list)' });
  await app.waitText('Payment Voucher List');
  await app.sleep(3);
}
/** Payment Voucher List -> F2 -> a new payment; Payment Mode: Cash Account (Enter). */
export async function newPayment(app: App): Promise<void> {
  await openPaymentList(app);
  await app.press('F2', { note: 'Create (F2)' });
  await app.waitText('Payment Voucher');
  await app.sleep(2.5);
  await app.press('Enter', { note: 'Payment Mode: Cash Account' });
  await app.sleep(1.5);
}
/** Line i: Account `ledger` (Ledger Master list), amount, Enter. True when the allocation popup opened. */
/** Debit amount of payment line i: the edit box when it is open, else the grid cell text. */
export async function lineAmount(app: App, i = 0): Promise<number> {
  const box = app.page.locator(`${AMOUNT_CELL(i)}:visible`);
  if (await box.count()) return money(await box.inputValue());
  return money(await app.page.locator(`xpath=(//div[@role="row"][@row-index="${i}"][not(ancestor::ngb-modal-window)]//div[@col-id="drAmount"])[1]`).innerText({ timeout: 5000 }).catch(() => ''));
}
export async function paymentLine(app: App, ledger: string, amount: number, i = 0, enter = true): Promise<boolean> {
  await app.press('Space', { target: LEDGER_CELL(i), optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list (Space)' });
  await app.waitText('Ledger Master');
  await app.fill(`xpath=${LAST}//input[@id="SearchBox"]`, ledger, { insideModal: true, note: `Search ${ledger}` });
  await app.sleep(2.5);
  await app.click(`xpath=${LAST}//div[@col-id][normalize-space()="${ledger}"]`, { insideModal: true, note: ledger });
  await app.press('Enter', { note: `Take ${ledger}` });
  await app.sleep(2);
  await app.press('Control+A', { target: AMOUNT_CELL(i) });
  for (const ch of String(amount)) await app.press(ch, { target: AMOUNT_CELL(i), note: `Amount ${amount}` });
  if (!enter) return false;
  await app.press('Enter', { target: AMOUNT_CELL(i), note: 'Enter on the amount' });
  await app.sleep(2.5);
  return allocOpen(app);
}
/** Text of the Allocation cell of line i ('% Allocate' / '% Edit Allocation' / '% Re-allocate' / ''). */
export async function allocCell(app: App, i = 0): Promise<string> {
  const t = await app.page.locator(`xpath=(//div[@role="row"][@row-index="${i}"]//div[@col-id="cus_allocate"])`).allTextContents().catch(() => [] as string[]);
  return norm(t.join(' '));
}
/** Is there an Allocation column in the voucher grid? */
export async function allocColumnShown(app: App): Promise<boolean> {
  return (await app.page.locator('xpath=//div[contains(@class,"ag-header-cell")][@col-id="cus_allocate"][not(contains(@class,"ag-hidden"))]').filter({ visible: true }).count()) > 0;
}
/** Click the Allocation button of line i. */
export async function openAllocation(app: App, i = 0): Promise<void> {
  await app.click(`xpath=(//div[@role="row"][@row-index="${i}"]//div[@col-id="cus_allocate"]//button)[1]`, { note: `Allocation button of line ${i + 1}` });
  await app.sleep(2);
}
export type Saved = { said: string; ok: boolean; voucherLinkid: number };
/** F10 on the payment; the toasts, and the voucher linkid from the save answer (recguid). */
export async function savePayment(app: App): Promise<Saved> {
  const read = watchNotes(app);
  let linkid = 0;
  const onResp = async (r: import('@playwright/test').Response) => {
    try {
      if (r.request().method() !== 'POST' || !isGatewayCall(r.url()) || !/voucher/i.test(new URL(r.url()).pathname)) return;
      const j = JSON.parse(await r.text()) as { status?: { recguid?: string; status?: string } };
      if (String(j?.status?.status) === '1' && Number(j?.status?.recguid) > 0) linkid = Number(j.status!.recguid);
    } catch { /* ignore */ }
  };
  app.page.on('response', onResp);
  let said = '';
  let last = '';
  const f10 = async () => {
    await app.press('F10', { note: 'Save the payment (F10)' });
    for (let t = 0; t < 40; t++) {
      const n = await read();
      if (n.length || (await os.seen(app, 'Select Format'))) break;
      await app.page.waitForTimeout(250);
    }
    await app.page.waitForTimeout(1500);
    return norm(`${notesText(await read())} ${await windowsText(app)}`);
  };
  try {
    // Modify Payment Voucher (probe 5, 28-Dec-2026): after the allocation window is submitted the focus is put on the
    // filled Date box (#txtEntryDate1) and F10 there answers 'Date is mandatory'; Tab off the date and F10 updates.
    const onDate = await app.page.evaluate(() => (document.activeElement as HTMLInputElement | null)?.id === 'txtEntryDate1'
      && /\d/.test((document.activeElement as HTMLInputElement).value));
    said = last = await f10();
    if (onDate && /Date is mandatory/i.test(said) && !/successfully/i.test(said)) {
      await app.screenshot('date_is_mandatory');
      await app.note(`APP ISSUE: F10 with the focus on the filled Date box (${await app.page.locator('#txtEntryDate1').inputValue().catch(() => '?')}) answered '${said}'; Tab off the date and F10 again`);
      await app.press('Tab', { note: 'Tab off the Date box' });
      await app.sleep(0.8);
      last = await f10();
      said = `${said} || ${last}`;
    }
  } finally {
    app.page.off('response', onResp);
  }
  const ok = /saved successfully|updated successfully|Select Format/i.test(last);
  if (!ok) await app.screenshot('save_refused');
  if (ok) {
    await app.click('role=button:Close', { optional: true, insideModal: true, timeoutMs: 2000 });
    await app.sleep(1);
    await os.home(app);
  }
  return { said, ok, voucherLinkid: linkid };
}
/** A whole payment: Cash -> `ledger` `amount` -> allocation per group (rows by amount or %) -> Submit -> F10.
 *  allocation undefined = take what the popup shows (preallocated defaults) and Submit. */
export async function payment(app: App, ledger: string, amount: number, allocation?: { group: string; rows: { centre: string; pct?: number; amount?: number }[] }[]): Promise<Saved> {
  await newPayment(app);
  const opened = await paymentLine(app, ledger, amount);
  halt(app);
  expect(opened, `the Cost Centre Allocation popup opens on Enter in the amount of ${ledger}`).toBe(true);
  for (const g of allocation ?? []) await allocFill(app, g.group, g.rows);
  const sub = await allocSubmit(app);
  halt(app);
  expect(sub.closed, `the allocation is accepted (${sub.text})`).toBe(true);
  const saved = await savePayment(app);
  halt(app);
  expect(saved.ok, `the payment is saved (${saved.said})`).toBe(true);
  return saved;
}
/** Payment Voucher List -> the newest payment of `ledger` with `amountText` -> Enter (opens it). */
export type PayRow = { voucherNo: string; ledger: string; amount: number; rowIndex: string };
/** Rows of the open Payment Voucher List (the list shows the amount as '5000.00', live 28-Dec-2026). */
export async function paymentRows(app: App): Promise<PayRow[]> {
  const raw = await app.page.evaluate(() => [...document.querySelectorAll('[role=row][row-index]')]
    .filter((r) => !r.closest('ngb-modal-window') && !r.closest('.ag-header') && (r as HTMLElement).getClientRects().length)
    .map((r) => {
      const o: Record<string, string> = { rowIndex: r.getAttribute('row-index') || '' };
      r.querySelectorAll('[col-id]').forEach((c) => { o[c.getAttribute('col-id') || ''] = ((c as HTMLElement).innerText || '').trim(); });
      return o;
    }));
  return raw.filter((r) => r.tmp_ledgername).map((r) => ({ voucherNo: r.voucherNo || '', ledger: r.tmp_ledgername, amount: money(r.tmp_amount), rowIndex: r.rowIndex }));
}
/** Is a payment of `ledger` with `amount` in today's Payment Voucher List? */
export async function paymentListed(app: App, ledger: string, amount: number): Promise<boolean> {
  await openPaymentList(app);
  const rows = (await paymentRows(app)).filter((r) => r.ledger === ledger && Math.abs(r.amount - amount) < 0.005);
  await app.note(`Payment Voucher List rows of ${ledger} ${amount}: ${JSON.stringify(rows)}`);
  return rows.length > 0;
}
/** Payment Voucher List -> the newest payment of `ledger` with `amount` (number, or text like '1,045.00') -> Enter. */
export async function openPaymentFromList(app: App, ledger: string, amount: number | string): Promise<void> {
  const want = typeof amount === 'number' ? amount : money(amount);
  await openPaymentList(app);
  const rows = (await paymentRows(app)).filter((r) => r.ledger === ledger && Math.abs(r.amount - want) < 0.005);
  await app.note(`Payment Voucher List rows of ${ledger} ${want}: ${JSON.stringify(rows)}`);
  // DOM order of ag-grid rows is not the list order (run b6): take the highest voucher number
  const pick = [...rows].sort((a, b) => Number(a.voucherNo) - Number(b.voucherNo)).pop();
  const idx = pick ? pick.rowIndex : '-1';
  await app.click(`xpath=(//div[@role="row"][@row-index="${idx}"][not(ancestor::ngb-modal-window)]//div[@col-id="tmp_ledgername"])[1]`, { note: `Payment ${pick?.voucherNo ?? '(none)'} of ${ledger} ${want}` });
  await app.press('Enter', { note: 'Open the voucher' });
  await app.sleep(4);
}
/** Delete the open voucher (Del -> Yes); what the app said. */
/** Modify the opened voucher: the 'F3 Modify' button (lib/voucherListSteps.ts modifyStart). Run b4 (TC_CCM_046): the F3 key
 *  pressed from the grid left the voucher date empty and the update was refused with 'Date is mandatory'. */
export async function modifyVoucher(app: App): Promise<void> {
  const btn = 'role=button[name=/F3\\s*Modify/]';
  if (await app.page.locator(btn).count()) await app.click(btn, { note: 'F3 Modify' });
  else await app.press('F3', { optional: true, note: 'F3 Modify' });
  await app.sleep(2);
}
export async function deleteOpenVoucher(app: App): Promise<string> {
  const read = watchNotes(app);
  await app.press('Delete', { note: 'Del' });
  await app.sleep(1.5);
  await app.click(`xpath=${LAST}//button[normalize-space()="Yes"]`, { insideModal: true, note: 'Yes, delete' });
  const n = await waitNotes(app, read, 8000, /delete/i);
  await os.home(app);
  return notesText(n);
}

/** Department rows of the sheet's key data (amounts of INR 20,00,000). */
export const DEPT_ROWS = DEPT_CENTRES.map((c, i) => ({ centre: c, amount: DEPT_AMOUNTS[i] }));
export const ZONE_ROWS = ZONE_CENTRES.map((c, i) => ({ centre: c, amount: ZONE_AMOUNTS[i] }));
/** Sum of a voucher's allocation rows per group linkid. */
export function sumByGroup(items: AllocItem[]): Record<number, number> {
  const o: Record<number, number> = {};
  for (const it of items) o[it.costCentreGroupLinkid] = Math.round(((o[it.costCentreGroupLinkid] ?? 0) + it.amount) * 100) / 100;
  return o;
}

// ------------------------------------------------------------------------------------------------ reports (screen)
// Report > Management Report > Cost Centre Group Report / Cost Centre Report / Cost Centre Expense Summary / Cost Centre
// Trial Balance = routes /report/costcentre/group|centre|expense|trialbalance (one component, live 28-Dec-2026):
// #txtCcFromDate / #txtCcToDate (financial year by default), #drpCcGroup, #drpCcCentre, ledger select, #txtCcLedgerSearch
// (Trial Balance), #btnCcView, #btnCcReset.
export type ReportKind = 'group' | 'centre' | 'expense' | 'trialbalance';
export const REPORT_TITLE: Record<ReportKind, string> = {
  group: 'Cost Centre Group-wise Report', centre: 'Cost Centre-wise Report', expense: 'Cost Centre-wise Expense Summary', trialbalance: 'Cost Centre Trial Balance',
};
export const REPORT_MENU: Record<ReportKind, string> = {
  group: 'Management Report / Cost Centre Group Report', centre: 'Management Report / Cost Centre Report',
  expense: 'Management Report / Cost Centre Expense Summary', trialbalance: 'Management Report / Cost Centre Trial Balance',
};
/** Open a Cost Centre report through the side-menu search (as a user does). */
export async function openReport(app: App, kind: ReportKind, via: 'menu' | 'url' = 'menu'): Promise<void> {
  if (via === 'url') {
    await app.goto(`/report/costcentre/${kind}`);
    await app.waitText(REPORT_TITLE[kind]);
    await app.sleep(2);
    return;
  }
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Cost Centre', { insideModal: true, note: 'Menu search: Cost Centre' });
  await app.sleep(2);
  await app.click(`xpath=//p[normalize-space()="${REPORT_MENU[kind]}"]`, { insideModal: true, note: REPORT_MENU[kind] });
  await app.waitText(REPORT_TITLE[kind]);
  await app.sleep(2);
}
/** Open a report by its address; true when its title shows within 15 s (no failure recorded when it does not). */
export async function tryReport(app: App, kind: ReportKind): Promise<boolean> {
  await os.home(app);
  await app.goto(`/report/costcentre/${kind}`, { note: `Open ${REPORT_TITLE[kind]} (address)` });
  for (let t = 0; t < 30; t++) {
    if (await app.page.getByText(REPORT_TITLE[kind], { exact: true }).first().isVisible().catch(() => false)) { await app.sleep(2); return true; }
    await app.page.waitForTimeout(500);
  }
  await app.screenshot(`report_${kind}_not_opened`);
  return false;
}
// Filter selects (live 28-Dec-2026): #drpCcGroup ('Cost Centre Group'), #drpCcCentre ('Cost Centre'; on the Trial Balance its
// options read 'Centre (Group)'), #drpCcLedger ('Ledger' / 'Expense Ledger'). The Expense Summary has the dates fixed to the FY.
export const REPORT_SELECT = { group: 'select#drpCcGroup', centre: 'select#drpCcCentre', ledger: 'select#drpCcLedger' } as const;
/** Pick the option of a report filter whose text is `text` or starts with `text (`. */
export async function reportPick(app: App, which: keyof typeof REPORT_SELECT, text: string): Promise<void> {
  const sel = REPORT_SELECT[which];
  const opts = (await options(app, sel, true)).map((o) => o.trim());
  const hit = opts.find((o) => bare(o) === text) ?? opts.find((o) => bare(o).startsWith(`${text} (`)) ?? text;
  await app.select(sel, hit, { note: `${which}: ${hit}` });
  await app.sleep(0.8);
}
/** Indian money format as the reports show it: 2000000 -> '20,00,000.00'. */
export const inr = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** Type a date (dd-mm-yyyy) in the From / To box. */
export async function reportDate(app: App, which: 'From' | 'To', ddmmyyyy: string): Promise<void> {
  const id = which === 'From' ? 'input#txtCcFromDate' : 'input#txtCcToDate';
  await app.click(id, { note: `${which} Date` });
  await app.press('Control+a', { target: id });
  await app.fill(id, ddmmyyyy, { note: `${which} Date ${ddmmyyyy}` });
  await app.press('Tab', { target: id });
  await app.sleep(0.5);
}
export type ReportOut = { text: string; tables: string[][][] };
/** View; the text under the filter form and every table (rows of cell texts). */
export async function reportView(app: App): Promise<ReportOut> {
  const read = watchNotes(app);
  await app.click('#btnCcView', { note: 'View' });
  await app.sleep(3);
  const out = await app.page.evaluate(() => {
    const host = document.querySelector('app-costcentre-report') as HTMLElement | null;
    if (!host) return { text: '', tables: [] as string[][][] };
    const form = host.querySelector('#frmCostCentreReport');
    const parts: string[] = [];
    let n = form?.nextElementSibling as HTMLElement | null;
    while (n) { parts.push(n.innerText || ''); n = n.nextElementSibling as HTMLElement | null; }
    const tables = [...host.querySelectorAll('table')].map((t) => [...t.querySelectorAll('tr')].map((tr) => [...tr.querySelectorAll('th,td')].map((c) => ((c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim())));
    return { text: parts.join('\n').replace(/[ \t]+/g, ' '), tables };
  });
  const n = notesText(await read());
  return { text: norm(`${n} ${out.text}`), tables: out.tables };
}
/** Cost Centre-wise report of one centre (optionally one ledger): the text shown after View. */
export async function reportCentre(app: App, centre: string, ledger?: string): Promise<string> {
  await openReport(app, 'centre');
  await reportPick(app, 'centre', centre);
  if (ledger) await reportPick(app, 'ledger', ledger);
  return (await reportView(app)).text;
}

// ------------------------------------------------------------------------------------------------ general ledger
/** Closing balance of a ledger in the Ledger Master list (Alt+L) as a signed number: Dr +, Cr -. */
export async function ledgerBal(app: App, name: string): Promise<number> {
  const t = await om.ledgerBalance(app, name);
  const n = t.trim() ? money(t) : 0;
  return /Cr/i.test(t) ? -n : n;
}
export const CASH = 'Cash Account';
