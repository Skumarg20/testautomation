// TC_SUP_035: Search the list for a Ticket ID or a visible ProblemType text   (P2; scenario SH-35)
// Source: test-cases/library/support.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: from the Angular source as read by ai-projects e2e/pages/support/ticket_list.py and
// backend/knowledge/e2e_scenarios/support-helpdesk.md (search #SearchBox, support-ticket.component.html:167-170; grid
// #supportTicket, cells [col-id=TicketNo] / [col-id=SubProblemTypeMargDescriptin] = the visible ProblemType).
// Code risk D8: the filter runs on the Problemtype field, not the visible column (support-ticket.component.ts:43,
// :513-524); the sheet's expected results are asserted, so the Ticket ID / ProblemType searches FAIL if D8 is real.
// Test data: the licence's REAL tickets (read only; tickets cannot be made without writing to Marg's live desk).
// Precondition: at least two tickets with different problem types - the test fails if the licence has fewer.
// Any support-desk write / OTP / SMS / mail / WhatsApp request is aborted and fails the test.
// Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page, Request, Response, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import { getToasts, pageNow } from '../../lib/safety';
import { settings } from '../../lib/config';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Chemist';
/** Writes to Marg's LIVE support desk and every message channel: aborted (no real ticket, chat, WhatsApp, SMS, e-mail). */
const SENDS = /MargSupport\/Save|MBSupportDeleteRecord|MBSupportUpdateStatus|MBSupportInsertChatRecord|SendOTP|CheckOTP|SendSMS|SendBulkSMS|ForgotPasswordMail|SendEmail|SendWhatsapp|Whatsapp\/sendMessage/i;
const TICKET_LIST = /MargSupport\/MargPrtnerSupprtDetail/i;
const SAVE = /MargSupport\/Save(\?|$)/i;
const MODAL = 'ngb-modal-window';
type Ticket = Record<string, unknown>;

async function guardSends(page: Page): Promise<{ sent: string[]; off: () => Promise<void> }> {
  const sent: string[] = [];
  const abort = async (route: Route) => { sent.push(`${route.request().method()} ${route.request().url().split('?')[0]}`); await route.abort(); };
  await page.route(SENDS, abort);
  return { sent, off: () => page.unroute(SENDS, abort) };
}

/** A canned reply for one support-desk write. Registered AFTER guardSends, so it answers first and nothing leaves the
 *  browser. `reply` can be changed between clicks; `got` holds every request it answered. */
async function stubWrite(page: Page, url: RegExp, json: unknown, status = 200) {
  const reply = { status, json };
  const got: Request[] = [];
  const answer = async (route: Route) => {
    got.push(route.request());
    await route.fulfill({ status: reply.status, contentType: 'application/json', body: JSON.stringify(reply.json) });
  };
  await page.route(url, answer);
  return { got, reply, off: () => page.unroute(url, answer) };
}

/** Every request whose URL matches, from now until off(). */
function watch(page: Page, url: RegExp): { seen: Request[]; off: () => void } {
  const seen: Request[] = [];
  const on = (r: Request) => { if (url.test(r.url())) seen.push(r); };
  page.on('request', on);
  return { seen, off: () => { page.off('request', on); } };
}

/** The fields a request carried: a JSON body (or its Jsondata part) plus the query string. */
function bodyOf(req: Request): Record<string, unknown> {
  const raw = req.postData() ?? '';
  let obj: Record<string, unknown> = {};
  try {
    obj = raw ? JSON.parse(raw) : {};
  } catch {
    const part = /name="Jsondata"\r?\n\r?\n([\s\S]*?)\r?\n--/.exec(raw);
    if (part) obj = JSON.parse(part[1]);
  }
  if (typeof obj.Jsondata === 'string') obj = JSON.parse(obj.Jsondata);
  new URL(req.url()).searchParams.forEach((v, k) => { if (!(k in obj)) obj[k] = v; });
  return obj;
}

/** The app said `text` (a toast/alert) since `since`: the toast recorder or the screen. */
async function said(page: Page, text: RegExp, since: number, what: string, timeout = 15000): Promise<void> {
  await expect.poll(async () => (await getToasts(page)).some((t) => t.at >= since && text.test(t.t))
    || (await page.getByText(text).first().isVisible().catch(() => false)), { message: what, timeout }).toBe(true);
}
async function saidAny(page: Page, text: RegExp, since: number): Promise<boolean> {
  return (await getToasts(page)).some((t) => t.at >= since && text.test(t.t))
    || (await page.getByText(text).first().isVisible().catch(() => false));
}

/** Header Help button -> the Help drawer slides in. */
async function openHelp(page: Page): Promise<void> {
  await page.locator('a[title="Help"]').first().click();
  await expect(page.locator('.helpPanel .help-window').getByText(/^\s*Help\s*\?\s*$/).first(), 'the Help drawer is open')
    .toBeInViewport({ timeout: 15000 });
}

/** Help drawer -> "Raise ticket"; returns the list reply (read: POST MargSupport/MargPrtnerSupprtDetail), null if none came. */
function clickRaiseTicket(page: Page): Promise<Response | null> {
  const list = page.waitForResponse(TICKET_LIST, { timeout: 60000 }).catch(() => null);
  return page.locator('.helpPanel .help-window').getByText('Raise ticket', { exact: true }).first().click().then(() => list);
}

/** The "Support Ticket" screen and its grid are shown; the tickets of the list reply (Data.Data.Details). */
async function ticketScreen(page: Page, list: Response | null): Promise<Ticket[]> {
  await expect(page, 'the Support Ticket screen (/support/support-ticket)').toHaveURL(/\/support\/support-ticket/, { timeout: 30000 });
  await expect(page.getByRole('heading', { name: 'Support Ticket', exact: true }), 'heading "Support Ticket"').toBeVisible({ timeout: 60000 });
  expect(list, 'the ticket list was read').toBeTruthy();
  const body = await list!.json().catch(() => null);
  const rows = body?.Data?.Data?.Details;
  expect(Array.isArray(rows), 'the list reply carries the tickets (Data.Data.Details)').toBe(true);
  await expect(page.locator('#supportTicket'), 'the ticket grid is shown').toBeVisible({ timeout: 60000 });
  return rows as Ticket[];
}

/** "Create/F2" -> the "Create Ticket" window. */
async function openCreate(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Create/F2' }).click();
  await expect(page.locator(`${MODAL} .modal-title`).last(), 'the "Create Ticket" window opens').toHaveText(/Create Ticket/, { timeout: 15000 });
}

const ticketWindow = (page: Page) => page.locator(MODAL).filter({ has: page.locator('#Description') }).last();
const footerButton = (page: Page, name: string) => ticketWindow(page).getByRole('button', { name, exact: true });

/** Picks the first option after "Select" (the cascade fills Sub Disposition / Problem Type after the box above). */
async function pick(page: Page, id: string, what: string): Promise<string> {
  const box = ticketWindow(page).locator(`#${id}`);
  await expect.poll(() => box.locator('option').count(), { message: `${what} has options besides "Select"`, timeout: 20000 }).toBeGreaterThan(1);
  await box.selectOption({ index: 1 });
  const text = (await box.locator('option:checked').innerText()).trim();
  expect(text, `${what}: an option other than "Select" is picked`).not.toMatch(/^\s*Select\s*$/i);
  return text;
}

const DESC = 'QA test ticket - please ignore';

/** Main Disposition, Sub Disposition, Problem Type (any option) and the Description; the picked texts. */
async function fillTicket(page: Page, desc = DESC): Promise<{ main: string; sub: string; problem: string; desc: string }> {
  const main = await pick(page, 'Main_Disposition', 'Main Disposition');
  const sub = await pick(page, 'Sub_Disposition', 'Sub Disposition');
  const problem = await pick(page, 'ticket-support', 'Problem Type');
  await ticketWindow(page).locator('#Description').fill(desc);
  // the "May be this is useful for you!" suggestions close 200 ms after focus leaves the Description
  await ticketWindow(page).locator('.modal-title').click();
  await page.locator('ngb-popover-window').waitFor({ state: 'hidden', timeout: 3000 }).catch(() => undefined);
  return { main, sub, problem, desc };
}

/** The ticket window still holds what was typed. */
async function formKept(page: Page, f: { main: string; sub: string; problem: string; desc: string }): Promise<void> {
  const w = ticketWindow(page);
  await expect(w, 'the Create Ticket window stays open').toBeVisible();
  await expect(w.locator('#Main_Disposition option:checked'), 'Main Disposition kept').toHaveText(f.main);
  await expect(w.locator('#Sub_Disposition option:checked'), 'Sub Disposition kept').toHaveText(f.sub);
  await expect(w.locator('#ticket-support option:checked'), 'Problem Type kept').toHaveText(f.problem);
  await expect(w.locator('#Description'), 'Description kept').toHaveValue(f.desc);
}

/** Grid row (all its ag-Grid parts) of a ticket, found by its Ticket ID cell. */
async function rowOf(page: Page, ticketNo: string) {
  const cell = page.locator('#supportTicket .ag-cell[col-id="TicketNo"]').filter({ hasText: new RegExp(`^\\s*${ticketNo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`) }).first();
  await expect(cell, `ticket ${ticketNo} is in the grid`).toBeVisible({ timeout: 30000 });
  const idx = await cell.locator('xpath=ancestor::*[@row-index][1]').getAttribute('row-index');
  return page.locator(`#supportTicket .ag-row[row-index="${idx}"]`);
}

/** Serves the licence's REAL ticket list with the Status of its top rows (newest first, the app's own order) set to
 *  what the case needs. Only the copy the browser gets changes: nothing changes on Marg's desk. */
async function serveTickets(page: Page, statuses: string[]): Promise<{ rows: Ticket[]; error: string; off: () => Promise<void> }> {
  const out = { rows: [] as Ticket[], error: '', off: async () => undefined as void };
  const serve = async (route: Route) => {
    const res = await route.fetch();
    const body = await res.json().catch(() => null);
    const d = body?.Data?.Data?.Details;
    if (!Array.isArray(d) || d.length < statuses.length) {
      out.error = `the QA licence has ${Array.isArray(d) ? d.length : 'no'} support ticket(s); this case needs ${statuses.length} to show`;
      await route.fulfill({ response: res });
      return;
    }
    const top = [...d].sort((a: Ticket, b: Ticket) => ((a.ID as number) > (b.ID as number) ? -1 : 1));
    out.rows = statuses.map((s, i) => { top[i].Status = s; return top[i]; });
    await route.fulfill({ response: res, json: body });
  };
  await page.route(TICKET_LIST, serve);
  out.off = () => page.unroute(TICKET_LIST, serve);
  return out;
}

test('Search the list for a Ticket ID or a visible ProblemType text → only that ticket / only matching rows → no match = empty grid → cleared = all tickets again',
  { tag: ['@TC_SUP_035', '@p2', '@support', '@ticket'] }, async ({ app }) => {
  app.meta({ id: 'TC_SUP_035', createsData: false });
  const page = app.page;
  const guard = await guardSends(page);
  const ids = page.locator('#supportTicket .ag-cell[col-id="TicketNo"]');
  const types = page.locator('#supportTicket .ag-cell[col-id="SubProblemTypeMargDescriptin"]');
  const search = page.locator('#SearchBox');
  let list: Response | null = null;
  let tickets: Ticket[] = [];
  let ticketNo = '';
  let problem = '';
  let shownBefore = 0;
  try {
    await test.step('1. Log in and open company QA Chemist; wait for the dashboard', async () => {
      await app.useCompany(COMPANY);
      await expect(page, 'the dashboard is open').toHaveURL(/\/dashboard/, { timeout: 30000 });
    });
    await test.step('2. Click the Help button (question-mark icon, title "Help") in the top header bar', async () => {
      await openHelp(page);
    });
    await test.step('3. In the Help drawer, Support section, click "Raise ticket"', async () => {
      list = await clickRaiseTicket(page);
    });
    await test.step('4. Wait for the "Support Ticket" screen (URL /support/support-ticket) and its ticket grid to load', async () => {
      tickets = await ticketScreen(page, list);
      await expect(ids.first(), 'the grid shows tickets').toBeVisible({ timeout: 30000 });
      shownBefore = await ids.count();
    });
    await test.step('5. Note one Ticket ID and the ProblemType text of another row', async () => {
      const a = tickets.find((t) => String(t.TicketNo ?? '').trim() !== '');
      const b = tickets.find((t) => a && t !== a && String(t.SubProblemTypeMargDescriptin ?? '').trim() !== ''
        && String(t.SubProblemTypeMargDescriptin).trim() !== String(a.SubProblemTypeMargDescriptin ?? '').trim());
      expect(a && b, 'precondition: at least two tickets with different problem types').toBeTruthy();
      ticketNo = String(a!.TicketNo).trim();
      problem = String(b!.SubProblemTypeMargDescriptin).trim();
    });
    await test.step('6. Click the search box above the grid and type the Ticket ID', async () => {
      await search.click();
      await search.pressSequentially(ticketNo, { delay: 50 });
    });
    await test.step('7. Look at the rows', async () => {
      await expect(ids, 'searching the Ticket ID leaves only that ticket').toHaveCount(1, { timeout: 10000 });
      await expect(ids.first(), 'the row left is the searched ticket').toHaveText(ticketNo);
    });
    await test.step('8. Clear the box and type the visible ProblemType text', async () => {
      await search.fill('');
      await search.pressSequentially(problem, { delay: 30 });
    });
    await test.step('9. Look at the rows', async () => {
      // D8: if nothing is found, the filter used Problemtype instead of the visible column (defect)
      await expect(types.first(), 'searching the visible ProblemType leaves matching rows').toBeVisible({ timeout: 10000 });
      const shown = (await types.allInnerTexts()).map((t) => t.trim());
      expect(shown.length, 'at least one matching row').toBeGreaterThan(0);
      expect(shown.filter((t) => !t.toLowerCase().includes(problem.toLowerCase())), 'every row left has that ProblemType').toEqual([]);
    });
    await test.step('10. Type a text that matches nothing, e.g. zzqq', async () => {
      await search.fill('');
      await search.pressSequentially('zzqq', { delay: 50 });
      await expect(ids, "a text with no match shows a 'not found' state / empty grid").toHaveCount(0, { timeout: 10000 });
      // Expected: clearing the box shows all tickets again
      await search.fill('');
      await expect(ids, 'clearing the box shows all tickets again').toHaveCount(shownBefore, { timeout: 10000 });
    });
    expect(guard.sent, 'nothing is sent to the support desk').toEqual([]);
  } finally {
    await guard.off();
  }
  await os.home(app);
});
