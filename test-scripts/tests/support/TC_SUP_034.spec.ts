// TC_SUP_034: A 'Closed' ticket shows "Reopen". Click it, type a message and send, with **/MBSupportUpdateStatus stubbed
//   (P2; scenario SH-34)
// Source: test-cases/library/support.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: from the Angular source as read by ai-projects e2e/pages/support/ticket_list.py / support_chat.py (ReOpen
// column text "Reopen" only for Status 'Closed', ticket-template-button.ts:52-57; chat input .con-input, read-only
// unless reopened; send icon .con-sent-icn). Send = SupportChat.saveChat (support-chat.component.ts:75-99): body
// {Id, Status (StatusID, set to 5 by Reopen), Remarks, Problemtype, Description, ImageName, ImagePath}; on success it
// locks typing again (disableTypeMsg = true).
// Test data: tickets cannot be made without writing to Marg's live desk, so the script reads the licence's REAL list
// and serves the browser a copy whose two newest tickets are 'Closed' and 'Pending' (only that copy changes). The test
// fails if the licence has fewer than two tickets.
// SAFETY: MargSupport/MBSupportUpdateStatus is answered in the browser by a page.route stub ({"status":{"status":"1"}}):
// no ticket is reopened and no message reaches Marg's support team. Every other support-desk write / message send
// (incl. MBSupportInsertChatRecord) is aborted and fails the test. Not destructive.
// Note D7: Reopen checks 'Closed' while the edit rules check 'Pending' / 'Close'.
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

const UPDATE_STATUS = /MargSupport\/MBSupportUpdateStatus/i;
const MESSAGE = 'Issue still open - QA test';

test('A \'Closed\' ticket shows "Reopen" (not Pending) → Reopen → chat typing enabled → send (MBSupportUpdateStatus stubbed) → body Id, Status "5", Remarks, Problemtype, Description, ImageName, ImagePath → typing read-only again',
  { tag: ['@TC_SUP_034', '@p2', '@support', '@ticket'] }, async ({ app }) => {
  app.meta({ id: 'TC_SUP_034', createsData: false });
  const page = app.page;
  const guard = await guardSends(page);
  const served = await serveTickets(page, ['Closed', 'Pending']);
  const stub = await stubWrite(page, UPDATE_STATUS, { status: { status: '1' } });
  const chatInput = page.locator(`${MODAL} .con-input`).last();
  let list: Response | null = null;
  let closed: Ticket = {};
  let closedRow = page.locator('#supportTicket .ag-row').first();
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
      expect(served.error, 'a Closed and a Pending ticket to show').toBe('');
    });
    await test.step('5. Look at the ReOpen column of a Closed row and of a Pending row', async () => {
      closed = served.rows[0];
      closedRow = await rowOf(page, String(closed.TicketNo));
      const pendingRow = await rowOf(page, String(served.rows[1].TicketNo));
      await expect(closedRow.locator('.ag-cell[col-id="Status"]'), 'the first row is Closed').toHaveText(/^\s*Closed\s*$/i);
      await expect(pendingRow.locator('.ag-cell[col-id="Status"]'), 'the second row is Pending').toHaveText(/^\s*Pending\s*$/i);
      await expect(closedRow.getByText('Reopen', { exact: true }), '"Reopen" is shown for the Closed ticket').toBeVisible();
      await expect(pendingRow.getByText('Reopen', { exact: true }), '"Reopen" is not shown for the Pending ticket').toHaveCount(0);
    });
    await test.step('6. On the Closed row click "Reopen"', async () => {
      await closedRow.getByText('Reopen', { exact: true }).click();
      await expect(chatInput, 'the Support Chat opens').toBeVisible({ timeout: 15000 });
    });
    await test.step('7. In the Support Chat window click in the message box and type: Issue still open - QA test', async () => {
      await expect(chatInput, 'the message box is enabled (typing allowed)').toBeEditable();
      await chatInput.click();
      await chatInput.fill(MESSAGE);
      await expect(chatInput, 'the typed text is in the box').toHaveValue(MESSAGE);
    });
    await test.step('8. Click the send icon', async () => {
      await page.locator(`${MODAL} .con-sent-icn`).last().click();
      await expect.poll(() => stub.got.length, { message: 'MBSupportUpdateStatus is sent', timeout: 20000 }).toBe(1);
    });
    await test.step('9. Read the MBSupportUpdateStatus request body in DevTools', async () => {
      const b = bodyOf(stub.got[0]);
      expect(String(b.Id), 'Id = the ticket ID').toBe(String(closed.ID));
      expect(String(b.Status), 'Status "5"').toBe('5');
      expect(b.Remarks, 'Remarks = the typed text').toBe(MESSAGE);
      for (const k of ['Problemtype', 'Description', 'ImageName', 'ImagePath']) expect(b, `the body has ${k}`).toHaveProperty(k);
    });
    await test.step('10. Try to type again', async () => {
      await expect(chatInput, 'after sending, the message box is read-only again').not.toBeEditable({ timeout: 10000 });
      expect(stub.got.length, 'one message sent (to the stub)').toBe(1);
      expect(guard.sent, 'nothing reached Marg\'s support desk').toEqual([]);
    });
  } finally {
    await stub.off();
    await served.off();
    await guard.off();
  }
  // the chat sets keyboard:false (D12), so Esc may not close it: its own close button first
  await page.locator(MODAL).last().locator('.close, [aria-label="Close"], [title="Close"]').first().click({ timeout: 5000 }).catch(() => undefined);
  await os.home(app);
});
