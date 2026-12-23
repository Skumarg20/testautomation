// TC_SUP_008: Focus a ticket row   (P2; scenario SH-08)
// Source: test-cases/library/support.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: from the Angular source as read by ai-projects e2e/pages/support/ticket_list.py (grid #supportTicket,
// cells [col-id="TicketNo"]; "Other Info" pairs .borderLable .form-group, support-ticket.component.html:193-238,
// filled on row focus support-ticket.component.ts:222-228). Help button / Raise ticket as TC_SUP_017/019 live.
// Test data the script makes itself: a ticket cannot be created without raising a REAL ticket on Marg's live support
// desk (forbidden), so the ticket-list READ (MargSupport/MargPrtnerSupprtDetail) is answered by the test with two
// invented QA tickets: QA-T3 (Pending, with attachment screen.png) and QA-T2 (Closed, no attachment).
// QUESTION: the served row shape is the one ai-projects e2e/pages/support/desk_feed.py takes from the Angular source,
// not yet compared with a live response; the tick / cross glyphs (✅ / ❌ in ai-projects) are not checked live.
// Not destructive: nothing is saved; any support-desk write / OTP / SMS / mail / WhatsApp request is aborted and fails.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Locator, Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Chemist';
const SENDS = /MargSupport\/Save|MBSupportDeleteRecord|MBSupportUpdateStatus|MBSupportInsertChatRecord|SendOTP|CheckOTP|SendSMS|SendBulkSMS|ForgotPasswordMail|SendEmail|SendWhatsapp|Whatsapp\/sendMessage/i;
const TICKET_LIST = /MargSupport\/MargPrtnerSupprtDetail/i;
const TICK = /✅|✔|✓/;
const CROSS = /❌|✖|✗|✕|\bX\b/;

async function guardSends(page: Page): Promise<{ sent: string[]; off: () => Promise<void> }> {
  const sent: string[] = [];
  const abort = async (route: Route) => { sent.push(`${route.request().method()} ${route.request().url().split('?')[0]}`); await route.abort(); };
  await page.route(SENDS, abort);
  return { sent, off: () => page.unroute(SENDS, abort) };
}

interface QaTicket { id: number; no: string; status: string; date: string; main: string; sub: string; problem: string; image: string }
const WITH_FILE: QaTicket = { id: 9000003, no: 'QA-T3', status: 'Pending', date: '2026-10-03T11:20:00', main: 'QA Billing', sub: 'QA Sale bill', problem: 'QA Bill not saving', image: 'screen.png' };
const NO_FILE: QaTicket = { id: 9000002, no: 'QA-T2', status: 'Closed', date: '2026-10-02T09:05:00', main: 'QA GST', sub: 'QA GSTR-1', problem: 'QA Return filing', image: '' };
const row = (t: QaTicket) => ({
  ID: t.id, TicketNo: t.no, Status: t.status, StatusID: '1', Description: `QA ticket ${t.no} (served by TC_SUP_008)`,
  Problem: `QA ticket ${t.no}`, Problemtype: t.problem,
  SubDispostionID: '9101', SubDispostionDescriptin: t.main,
  ProblemTypeMargBookID: '9201', ProblemTypeMargBookDescriptin: t.sub,
  SubProblemTypeMargBookID: '9301', SubProblemTypeMargDescriptin: t.problem,
  TicketDate: t.date, ImageName: t.image, ImagePath: '', chats: 0,
});

test('Focus a ticket row → Other Info: Ticket Date yyyy-mm-dd, Main / Sub Disposition, Attachment tick (has file) or cross (none) → updates per row',
  { tag: ['@TC_SUP_008', '@p2', '@support', '@ticket'] }, async ({ app }) => {
  app.meta({ id: 'TC_SUP_008', createsData: false });
  const page = app.page;
  const drawer = page.locator('.helpPanel .help-window');
  const grid = page.locator('#supportTicket');
  const cell = (t: QaTicket) => grid.locator('[col-id="TicketNo"]').filter({ hasText: new RegExp(`^\\s*${t.no}\\s*$`) }).first();
  const info = (label: string): Locator => page.locator('.borderLable .form-group').filter({ has: page.getByText(label, { exact: true }) }).first();
  const serveList = async (route: Route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ Data: { Details: [row(NO_FILE), row(WITH_FILE)] }, status: { status: '1', error: {} } }) });
  };
  const guard = await guardSends(page);
  await page.route(TICKET_LIST, serveList);
  try {
    await test.step('1. Log in and open company QA Chemist; wait for the dashboard', async () => {
      await app.useCompany(COMPANY);
      await expect(page, 'the dashboard is open').toHaveURL(/\/dashboard/, { timeout: 30000 });
    });

    await test.step('2. Click the Help button (question-mark icon, title "Help") in the top header bar', async () => {
      await page.locator('a[title="Help"]').first().click();
      await expect(drawer.getByText(/^\s*Help\s*\?\s*$/).first(), 'the Help drawer is open').toBeInViewport({ timeout: 15000 });
    });

    await test.step('3. In the Help drawer, Support section, click "Raise ticket"', async () => {
      await drawer.getByText('Raise ticket', { exact: true }).first().click();
    });

    await test.step('4. Wait for the "Support Ticket" screen (URL /support/support-ticket) and its ticket grid to load', async () => {
      await expect(page).toHaveURL(/\/support\/support-ticket/, { timeout: 60000 });
      await expect(cell(WITH_FILE), 'the test tickets are in the grid').toBeVisible({ timeout: 60000 });
      await expect(cell(NO_FILE)).toBeVisible();
    });

    await test.step('5-6. Click once on a ticket row (or move to it with the Up/Down arrow keys); look at the "Other Info" panel next to the grid', async () => {
      await cell(WITH_FILE).click();
      await expect(page.getByText('Other Info').first(), 'the Other Info panel is shown').toBeVisible();
      await expect(info('Ticket Date'), 'Ticket Date as yyyy-mm-dd (first 10 characters)').toContainText(WITH_FILE.date.slice(0, 10));
      await expect(info('Ticket Date'), 'only the first 10 characters of the date (no time part)').not.toContainText('11:20');
      await expect(info('Main Disposition'), "the ticket's Main Disposition").toContainText(WITH_FILE.main);
      await expect(info('Sub Disposition'), "the ticket's Sub Disposition").toContainText(WITH_FILE.sub);
      await expect(info('Attachment'), 'Attachment shows a tick (the ticket has an attachment)').toContainText(TICK);
    });

    await test.step('7. Move to a ticket that has no attachment and look again', async () => {
      await cell(NO_FILE).click();
      await expect(info('Ticket Date'), 'the panel updates: Ticket Date of the new row').toContainText(NO_FILE.date.slice(0, 10));
      await expect(info('Main Disposition'), 'the panel updates: Main Disposition of the new row').toContainText(NO_FILE.main);
      await expect(info('Sub Disposition'), 'the panel updates: Sub Disposition of the new row').toContainText(NO_FILE.sub);
      await expect(info('Attachment'), 'Attachment shows a cross (X) when the ticket has none').toContainText(CROSS);
      await expect(info('Attachment'), 'no tick for a ticket without attachment').not.toContainText(TICK);
    });
    expect(guard.sent, 'nothing was sent to the support desk or as a message').toEqual([]);
  } finally {
    await page.unroute(TICKET_LIST, serveList);
    await guard.off();
  }
  await os.home(app);
});
