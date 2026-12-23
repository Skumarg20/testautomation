// TC_SUP_026: Complete a valid ticket with a .png attachment and click Save, with **/MargSupport/Save routed to
// {"Data":"1","status":{"status":"1"}}   (P2; scenario SH-26)
// Source: test-cases/library/support.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: from the Angular source as read by ai-projects e2e/pages/support/ticket_modal.py and
// backend/knowledge/e2e_scenarios/support-helpdesk.md; Help button and "Raise ticket" as TC_SUP_017/019 use them live.
// Body fields: create-ticket.component.ts:349-384, :388-451 (sent as JSON; a Jsondata part is read too). Message:
// global.ts:18945. Success = status.status "1" (StatusAction.cs:5); the window closes with data:true and the list reloads.
// SAFETY: MargSupport/Save is a write to Marg's LIVE support desk (and sends a WhatsApp + e-mail). It is answered in the
// browser by a page.route stub with the sheet's reply; every other support-desk write / message send is aborted, and
// the test proves the one Save was answered by the stub and nothing else was sent. No real ticket is created.
// Test data the script makes itself: an in-memory 1x1 .png (qa_ticket_026.png). Precondition: the QA user profile has a
// mobile number (Mobile is a hidden required field, D4) - else Save sends nothing and the test fails.
// Not destructive (nothing reaches the desk).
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

const PNG_B64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

test('Valid ticket with a .png attachment → Save once with MargSupport/Save stubbed {"Data":"1","status":{"status":"1"}} → one POST with the full body → "Record saved successfully." → window closes, list reloads → no real ticket',
  { tag: ['@TC_SUP_026', '@p2', '@support', '@ticket'] }, async ({ app }) => {
  app.meta({ id: 'TC_SUP_026', createsData: false });
  const page = app.page;
  const guard = await guardSends(page);
  const stub = await stubWrite(page, SAVE, { Data: '1', status: { status: '1' } });
  let list: Response | null = null;
  let picked = { main: '', sub: '', problem: '', desc: '' };
  let reloads = watch(page, TICKET_LIST);
  reloads.off();
  let since = 0;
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
      await ticketScreen(page, list);
    });
    await test.step('5. Click "Create/F2" at the top right (or press F2); the "Create Ticket" window opens', async () => {
      await openCreate(page);
    });
    await test.step('6-9. In Main Disposition * pick any option (not "Select"); In Sub Disposition * pick any option; In Problem Type * pick any option; In Description type: QA test ticket - please ignore', async () => {
      picked = await fillTicket(page);
    });
    await test.step('10. Click Attachment and pick the small .png', async () => {
      const chooser = page.waitForEvent('filechooser', { timeout: 15000 });
      await ticketWindow(page).locator('button[title="Attachment"]').click();
      await (await chooser).setFiles({ name: 'qa_ticket_026.png', mimeType: 'image/png', buffer: Buffer.from(PNG_B64, 'base64') });
      await expect(ticketWindow(page).locator('#fileName'), 'the .png is attached').toHaveValue(/qa_ticket_026\.png/, { timeout: 10000 });
    });
    await test.step('11. Click Save once', async () => {
      since = await pageNow(page);
      reloads = watch(page, TICKET_LIST);
      await footerButton(page, 'Save').click();
      await expect.poll(() => stub.got.length, { message: 'a MargSupport/Save request is sent', timeout: 20000 }).toBeGreaterThan(0);
    });
    await test.step('12. In DevTools Network open the single MargSupport/Save request and read its body (Jsondata)', async () => {
      await page.waitForTimeout(1500);   // a second request would follow at once
      expect(stub.got.length, 'exactly one MargSupport/Save is sent').toBe(1);
      expect(stub.got[0].method(), 'it is a POST').toBe('POST');
      const b = bodyOf(stub.got[0]);
      expect(String(b.ID), 'ID 0 (a new ticket)').toBe('0');
      expect(b.ProblemType_id, 'ProblemType_id "1"').toBe('1');
      for (const k of ['SubDispostionID', 'ProblemTypeMargBookID', 'SubProblemTypeMargBookID']) {
        expect(String(b[k] ?? ''), `${k} is sent`).not.toBe('');
      }
      expect(String(b.SubDispostionID_D ?? '').trim(), 'SubDispostionID_D = the Main Disposition picked').toBe(picked.main);
      expect(String(b.ProblemTypeMargBookID_D ?? '').trim(), 'ProblemTypeMargBookID_D = the Sub Disposition picked').toBe(picked.sub);
      expect(String(b.SubProblemTypeMargBookID_D ?? '').trim(), 'SubProblemTypeMargBookID_D = the Problem Type picked').toBe(picked.problem);
      expect(b.Description, 'Description = the typed text').toBe(picked.desc);
      for (const k of ['Mobile', 'FirmName', 'LicNo', 'PartnerCode', 'ProductLinkId', 'ProductName', 'ImageName',
        'MBVersion', 'MBDomain', 'BuildOn', 'UserEmail', 'BranchName', 'BranchCode']) {
        expect(b, `the body has ${k}`).toHaveProperty(k);
      }
      expect(String(b.Mobile ?? ''), 'Mobile is filled (hidden required field)').not.toBe('');
      expect(String(b.ImageName ?? ''), 'ImageName is filled').not.toBe('');
      expect(String(b.FileContent ?? ''), 'FileContent carries the .png in base64').toContain(PNG_B64.replace(/=+$/, ''));
    });
    await test.step('13. Look at the toast and the ticket list', async () => {
      await said(page, /Record saved successfully\./i, since, '"Record saved successfully." is shown');
      await expect(ticketWindow(page), 'the Create Ticket window closes').toHaveCount(0, { timeout: 10000 });
      await expect.poll(() => reloads.seen.length, { message: 'the ticket list request is sent again (list reloads)', timeout: 20000 }).toBeGreaterThan(0);
      expect(guard.sent, 'no real ticket, WhatsApp or e-mail: no write left the browser (the stub answered the Save)').toEqual([]);
      expect(stub.got.length, 'still exactly one Save, answered by the stub').toBe(1);
    });
  } finally {
    reloads.off();
    await stub.off();
    await guard.off();
  }
  await os.home(app);
});
