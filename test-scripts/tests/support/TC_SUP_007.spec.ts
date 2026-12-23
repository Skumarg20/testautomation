// TC_SUP_007: Ticket list grid   (P2; scenario SH-07)
// Source: test-cases/library/support.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: from the Angular source as read by ai-projects e2e/pages/support/ticket_list.py (ag-Grid #supportTicket,
// rows [row-index] in [ref="eBodyContainer"], cells [col-id="TicketNo"]; columns support-ticket.component.ts:144-165,
// sort by ID desc :429). Help button / Raise ticket as TC_SUP_017/019 use them live.
// Test data the script makes itself: tickets cannot be created without raising a REAL ticket on Marg's live support
// desk (forbidden), so the ticket-list READ (MargSupport/MargPrtnerSupprtDetail) is answered by the test with three
// invented QA tickets, served OUT of order (IDs 9000002, 9000001, 9000003); the grid must list them newest first.
// QUESTION: the served row shape is the one ai-projects e2e/pages/support/desk_feed.py takes from the Angular source,
// not yet compared with a live response.
// Not destructive: nothing is saved; any support-desk write / OTP / SMS / mail / WhatsApp request is aborted and fails.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Chemist';
const SENDS = /MargSupport\/Save|MBSupportDeleteRecord|MBSupportUpdateStatus|MBSupportInsertChatRecord|SendOTP|CheckOTP|SendSMS|SendBulkSMS|ForgotPasswordMail|SendEmail|SendWhatsapp|Whatsapp\/sendMessage/i;
const TICKET_LIST = /MargSupport\/MargPrtnerSupprtDetail/i;

async function guardSends(page: Page): Promise<{ sent: string[]; off: () => Promise<void> }> {
  const sent: string[] = [];
  const abort = async (route: Route) => { sent.push(`${route.request().method()} ${route.request().url().split('?')[0]}`); await route.abort(); };
  await page.route(SENDS, abort);
  return { sent, off: () => page.unroute(SENDS, abort) };
}

/** one invented ticket row in the shape support-ticket.component.ts reads */
function ticket(id: number, no: string, status: string, date: string, image = '') {
  return {
    ID: id, TicketNo: no, Status: status, StatusID: '1', Description: `QA ticket ${no} (served by TC_SUP_007)`,
    Problem: `QA ticket ${no}`, Problemtype: 'QA Bill not saving',
    SubDispostionID: '9101', SubDispostionDescriptin: 'QA Billing',
    ProblemTypeMargBookID: '9201', ProblemTypeMargBookDescriptin: 'QA Sale bill',
    SubProblemTypeMargBookID: '9301', SubProblemTypeMargDescriptin: 'QA Bill not saving',
    TicketDate: date, ImageName: image, ImagePath: '', chats: 0,
  };
}
const TICKETS = [
  ticket(9000002, 'QA-T2', 'Closed', '2026-10-02T09:05:00'),
  ticket(9000001, 'QA-T1', 'Closed', '2026-10-01T08:00:00'),
  ticket(9000003, 'QA-T3', 'Pending', '2026-10-03T11:20:00', 'screen.png'),
];

test('Ticket list grid → columns S.No., Ticket ID, ProblemType, Description, Status, ReOpen, Action → rows newest first (ID descending) → S.No. starts at 1',
  { tag: ['@TC_SUP_007', '@p2', '@support', '@ticket'] }, async ({ app }) => {
  app.meta({ id: 'TC_SUP_007', createsData: false });
  const page = app.page;
  const drawer = page.locator('.helpPanel .help-window');
  const grid = page.locator('#supportTicket');
  const rows = grid.locator('[ref="eBodyContainer"] [row-index]');
  let served = 0;
  const serveList = async (route: Route) => {
    served++;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ Data: { Details: TICKETS }, status: { status: '1', error: {} } }) });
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
      await expect(page.getByRole('heading', { name: 'Support Ticket', exact: true })).toBeVisible({ timeout: 60000 });
      await expect(grid.locator('[col-id="TicketNo"]').filter({ hasText: 'QA-T3' }).first(), 'the served tickets are in the grid').toBeVisible({ timeout: 60000 });
      expect(served, 'the ticket list was answered by the test (no live ticket data needed)').toBeGreaterThan(0);
    });

    await test.step('5. Read the grid column headers from left to right', async () => {
      const headers = (await grid.getByRole('columnheader').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
      expect(headers, 'columns in order: S.No., Ticket ID, ProblemType, Description, Status, ReOpen, Action')
        .toEqual(['S.No.', 'Ticket ID', 'ProblemType', 'Description', 'Status', 'ReOpen', 'Action']);
    });

    await test.step('6. Compare the Ticket ID of the first and second rows', async () => {
      const byIndex: [number, string, string][] = [];
      for (const r of await rows.all()) {
        const no = (await r.locator('[col-id="TicketNo"]').innerText().catch(() => '')).trim();
        if (no) byIndex.push([Number(await r.getAttribute('row-index')), no, (await r.locator('.ag-cell').first().innerText()).trim()]);
      }
      byIndex.sort((a, b) => a[0] - b[0]);
      expect(byIndex.map((x) => x[1]), 'rows are newest first: Ticket IDs go down from the top row (ID descending)').toEqual(['QA-T3', 'QA-T2', 'QA-T1']);
      expect(byIndex[0][2], 'S.No. starts at 1 on the top row').toBe('1');
    });
    expect(guard.sent, 'nothing was sent to the support desk or as a message').toEqual([]);
  } finally {
    await page.unroute(TICKET_LIST, serveList);
    await guard.off();
  }
  await os.home(app);
});
