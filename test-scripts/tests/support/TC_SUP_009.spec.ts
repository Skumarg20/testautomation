// TC_SUP_009: Double-click a ticket row   (P2; scenario SH-09)
// Source: test-cases/library/support.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: from the Angular source as read by ai-projects e2e/pages/support (ticket_list.py: grid #supportTicket,
// cells [col-id="TicketNo"] / [col-id="Description"]; support_chat.py: the chat is the dialog with "Ticket ID :",
// message box placeholder "Type your message"; support-chat.component.html:3, :42). Help / Raise ticket as TC_SUP_017/019.
// Test data the script makes itself: a ticket and its chat cannot exist without a REAL ticket on Marg's live support
// desk (forbidden), so two READS are answered by the test: the ticket list (MargSupport/MargPrtnerSupprtDetail) with
// one invented ticket QA-T3, and its chat (MargSupport/MBSupportGetChatRecord) with one customer ("C") and one support
// ("P") message. No message can be sent: MBSupportInsertChatRecord is aborted by the guard and must not be tried.
// QUESTION: the served shapes are those of ai-projects e2e/pages/support/desk_feed.py (from the Angular source), not
// compared with a live response. QUESTION: the sheet says the header shows "the row's Ticket ID" (the grid's Ticket ID
// column = TicketNo); ai-projects asserts the internal ID there - the sheet's value (TicketNo) is asserted.
// Code risk D11: the double-click is ignored while focus stays on a form field, so the grid is clicked first (sheet).
// Not destructive: nothing is saved or sent.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Chemist';
const SENDS = /MargSupport\/Save|MBSupportDeleteRecord|MBSupportUpdateStatus|MBSupportInsertChatRecord|SendOTP|CheckOTP|SendSMS|SendBulkSMS|ForgotPasswordMail|SendEmail|SendWhatsapp|Whatsapp\/sendMessage/i;
const TICKET_LIST = /MargSupport\/MargPrtnerSupprtDetail/i;
const CHAT = /MargSupport\/MBSupportGetChatRecord/i;
const CUSTOMER_MSG = 'QA customer: the sale bill does not save';
const SUPPORT_MSG = 'QA support reply: we are looking into it';

async function guardSends(page: Page): Promise<{ sent: string[]; off: () => Promise<void> }> {
  const sent: string[] = [];
  const abort = async (route: Route) => { sent.push(`${route.request().method()} ${route.request().url().split('?')[0]}`); await route.abort(); };
  await page.route(SENDS, abort);
  return { sent, off: () => page.unroute(SENDS, abort) };
}

const TICKET = {
  ID: 9000003, TicketNo: 'QA-T3', Status: 'Pending', StatusID: '1', Description: 'QA pending ticket (served by TC_SUP_009)',
  Problem: 'QA pending ticket', Problemtype: 'QA Bill not saving',
  SubDispostionID: '9101', SubDispostionDescriptin: 'QA Billing',
  ProblemTypeMargBookID: '9201', ProblemTypeMargBookDescriptin: 'QA Sale bill',
  SubProblemTypeMargBookID: '9301', SubProblemTypeMargDescriptin: 'QA Bill not saving',
  TicketDate: '2026-10-03T11:20:00', ImageName: '', ImagePath: '', chats: 2,
};

test('Double-click a ticket row → "Support Chat" with "Ticket ID : <Ticket ID>" → history: customer right, support left → message box read-only → Esc closes, list again',
  { tag: ['@TC_SUP_009', '@p2', '@support', '@ticket'] }, async ({ app }) => {
  app.meta({ id: 'TC_SUP_009', createsData: false });
  const page = app.page;
  const drawer = page.locator('.helpPanel .help-window');
  const grid = page.locator('#supportTicket');
  const chat = page.getByRole('dialog').filter({ hasText: /Ticket ID\s*:/ });
  const box = chat.getByPlaceholder('Type your message');
  let chatReads = 0;
  const serveList = async (route: Route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ Data: { Details: [TICKET] }, status: { status: '1', error: {} } }) });
  };
  const serveChat = async (route: Route) => {
    chatReads++;
    const details = [
      { MessageFrom: 'C', Remarks: '', Description: CUSTOMER_MSG, Cr_date: '03-10-2026 11:21' },
      { MessageFrom: 'P', Remarks: '', Description: SUPPORT_MSG, Cr_date: '03-10-2026 12:00' },
    ];
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ Data: { Status: 'success', Details: details }, status: { status: '1', error: {} } }) });
  };
  const guard = await guardSends(page);
  await page.route(TICKET_LIST, serveList);
  await page.route(CHAT, serveChat);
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
      await expect(grid.locator('[col-id="TicketNo"]').filter({ hasText: 'QA-T3' }).first(), 'the test ticket is in the grid').toBeVisible({ timeout: 60000 });
    });

    await test.step('5. Click on the grid (not in the search box), then double-click a ticket row (or press Enter on it)', async () => {
      const r = grid.locator('[ref="eBodyContainer"] [row-index]').filter({ has: page.locator('[col-id="TicketNo"]', { hasText: 'QA-T3' }) }).first();
      await r.locator('[col-id="TicketNo"]').click();
      await r.locator('[col-id="Description"]').dblclick();
    });

    await test.step('6. Look at the window header and the messages', async () => {
      await expect(chat.getByText(/Support Chat/i).first(), 'the "Support Chat" window opens').toBeVisible({ timeout: 30000 });
      await expect(chat, 'header "Ticket ID : <the row\'s Ticket ID>"').toContainText(/Ticket ID\s*:\s*QA-T3/);
      expect(chatReads, 'the message history was read for the ticket').toBeGreaterThan(0);
      const mine = chat.getByText(CUSTOMER_MSG).first();
      const theirs = chat.getByText(SUPPORT_MSG).first();
      await expect(mine, 'the customer message is shown').toBeVisible();
      await expect(theirs, 'the support reply is shown').toBeVisible();
      const a = await mine.boundingBox();
      const b = await theirs.boundingBox();
      expect(a && b, 'both messages have a position on screen').toBeTruthy();
      expect(a!.x + a!.width / 2, 'customer messages on the right, support / partner replies on the left').toBeGreaterThan(b!.x + b!.width / 2);
    });

    await test.step('7. Try to click and type in the message box at the bottom', async () => {
      await expect(box, 'the message box is shown').toBeVisible();
      await expect(box, 'the message box is read-only').not.toBeEditable();
      await box.click({ force: true });   // force: a read-only / disabled box is the expected state, the click is still tried
      await page.keyboard.type('QA typed text');
      await expect(box, 'nothing can be typed').toHaveValue('');
      expect(guard.sent.filter((s) => /InsertChatRecord/i.test(s)), 'no message can be sent').toEqual([]);
    });

    await test.step('8. Press Esc', async () => {
      await page.keyboard.press('Escape');
      await expect(chat, 'Esc closes the chat').toHaveCount(0, { timeout: 30000 });
      await expect(grid, 'the list is shown again').toBeVisible();
    });
    expect(guard.sent, 'nothing was sent to the support desk or as a message').toEqual([]);
  } finally {
    await page.unroute(CHAT, serveChat);
    await page.unroute(TICKET_LIST, serveList);
    await guard.off();
  }
  await os.home(app);
});
