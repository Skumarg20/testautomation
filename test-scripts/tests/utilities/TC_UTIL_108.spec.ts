// TC_UTIL_108: Switch company A to B, open the SMS Notification report and the bell   (P2; scenario NE-42)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: backend/knowledge/e2e_specs/notifications-export.md (live 2026-10-12): SMS Notification = /support/sms-notification,
//   h1 "SMS Notification", grid Show Use Date, Mobile No, Module Name, Message, No of SMS, data RegisterUser/GetSmsHistoryByuserID;
//   bell = link with title "Notifications", tabs #tbNType1 "Notification <n>" and #tbNType2 "Announcement <n>", feed
//   notification/NotificationList?isForDashboard=true. The report is opened by its route (as TC_UTIL_080); the menu path
//   Reports > Combined Report > Management Report was not walked live (K5).
// Companies: A = QA Garment, B = QA Chemist (sheet); switched with app.useCompany (the profile > Switch > company list path).
// Comparison: the server data (SMS log Data, bell feed Data) AND what the screen shows (grid rows, tab labels with badges).
// QUESTION: expected 3 ("no row in B belongs only to company A's own data") cannot be told from the log itself (it carries no
//   company); with expected 1 (same rows in A and B) it would flag every A-party message - not asserted, rows are logged.
// Safety: read only; every send / save request (SMS, WhatsApp, e-mail, reminder, notification, Profiler/Save) is aborted and
//   recorded, and the test fails if one was tried.
// Not destructive. Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Request, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as qa from '../../lib/qaCompany';

const A = 'QA Garment';
const B = 'QA Chemist';
const SENDS = /SendEmailPdfExcel|SendBulkSMSTemplate|InsertBulkReminderData|SchedulerSave|InsertNotification|SendWhatsapp|\/api\/SendMessage|Profiler\/Save/i;
const FEED = /notification\/NotificationList\?isForDashboard=true/i;

const dataOf = (body: string) => { try { return JSON.stringify((JSON.parse(body) as { Data?: unknown }).Data ?? null); } catch { return body; } };

/** SMS Notification: the server's log (Data) and the grid rows on the screen. */
async function smsLog(app: App): Promise<{ data: string; rows: string[] }> {
  const res = app.page.waitForResponse((r) => /GetSmsHistoryByuserID/i.test(r.url()), { timeout: 60000 });
  await app.goto('/support/sms-notification');
  await app.waitText('SMS Notification');
  const data = dataOf(await (await res).text());
  await app.sleep(3);
  for (const c of ['Show Use Date', 'Mobile No', 'Module Name', 'Message', 'No of SMS']) await app.assertText(c);
  const rows = (await app.page.locator('[role="row"][row-index]:not(.ag-header-row), table tbody tr').allInnerTexts())
    .map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean);
  return { data, rows };
}

/** Dashboard bell: the feed's Data and the two tab labels (with their badge counts). */
async function bell(app: App): Promise<{ feed: string; tabs: string[] }> {
  const res = app.page.waitForResponse((r) => FEED.test(r.url()), { timeout: 60000 });
  await app.goto('/dashboard');
  const feed = dataOf(await (await res).text());
  await app.sleep(3);
  await app.click('[title="Notifications"]', { note: 'Bell (title "Notifications")' });
  await app.sleep(2);
  const tabs = [
    (await app.page.locator('#tbNType1').first().innerText()).replace(/\s+/g, ' ').trim(),
    (await app.page.locator('#tbNType2').first().innerText()).replace(/\s+/g, ' ').trim(),
  ];
  expect(tabs[0], 'the "Notification" tab').toMatch(/^Notification/i);
  expect(tabs[1], 'the "Announcement" tab').toMatch(/^Announcement/i);
  await app.press('Escape', { note: 'Close the dropdown' });
  await app.sleep(1);
  return { feed, tabs };
}

test('Switch company A to B, open the SMS Notification report and the bell',
  { tag: ['@TC_UTIL_108', '@p2', '@utilities', '@notifications'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_108', createsData: false });
  const page = app.page;
  const tried: string[] = [];
  const block = async (route: Route) => { tried.push(`${route.request().method()} ${route.request().url()}`); await route.abort(); };
  const seen = (r: Request) => { if (SENDS.test(r.url()) && r.method() !== 'GET') tried.push(`seen ${r.method()} ${r.url()}`); };
  await page.context().route(SENDS, block);
  page.context().on('request', seen);
  let smsA = { data: '', rows: [] as string[] };
  let smsB = { data: '', rows: [] as string[] };
  let bellA = { feed: '', tabs: [] as string[] };
  let bellB = { feed: '', tabs: [] as string[] };
  try {
    await test.step('1. Log in and open company A (QA Garment); wait for the Dashboard', async () => {
      await app.useCompany(A);
      expect(await qa.current(page), 'company A is open').toBe(A);
    });
    await test.step('2-3. Open Reports > Combined Report > Management Report > SMS Notification (screen heading "SMS Notification", address /support/sms-notification); note every grid row', async () => {
      smsA = await smsLog(app);
      await app.note(`A: ${smsA.rows.length} grid row(s): ${JSON.stringify(smsA.rows).slice(0, 600)}`);
    });
    await test.step('4-5. Go back to the Dashboard and click the bell icon (title "Notifications") in the header; note the items in the "Notification" tab and the "Announcement" tab and the red / blue badge counts; close the dropdown', async () => {
      bellA = await bell(app);
      await app.note(`A bell: ${bellA.tabs.join(' | ')}`);
    });
    await test.step('6-7. Click the profile picture (top right) and click "Switch"; in the company list double-click company B (QA Chemist); wait for the Dashboard of company B; check the header shows company B\'s name', async () => {
      await app.useCompany(B);
      expect(await qa.current(page), "the header shows company B's name").toBe(B);
    });
    await test.step('8. Open Reports > Combined Report > Management Report > SMS Notification again and note every grid row', async () => {
      smsB = await smsLog(app);
      await app.note(`B: ${smsB.rows.length} grid row(s): ${JSON.stringify(smsB.rows).slice(0, 600)}`);
      expect(smsB.data, 'the SMS log of company B is the same as in company A (per user, not per company)').toBe(smsA.data);
      expect(smsB.rows, 'the SMS Notification grid in company B shows the same rows as in company A').toEqual(smsA.rows);
    });
    await test.step('9. Go back to the Dashboard, click the bell and note the Notification and Announcement items again', async () => {
      bellB = await bell(app);
      await app.note(`B bell: ${bellB.tabs.join(' | ')}`);
      expect(bellB.feed, 'the bell feed is the same in A and B (Marg-wide)').toBe(bellA.feed);
      expect(bellB.tabs, 'the Notification and Announcement lists (and badges) are the same in A and B').toEqual(bellA.tabs);
      expect(tried, 'no message is sent and nothing is saved').toEqual([]);
    });
    await test.step('10. Switch back to company A when done', async () => {
      await app.useCompany(A);
      expect(await qa.current(page), 'back in company A').toBe(A);
    });
  } finally {
    page.context().off('request', seen);
    await page.context().unroute(SENDS, block);
  }
});
