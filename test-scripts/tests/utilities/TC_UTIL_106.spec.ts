// TC_UTIL_106: GET notification/NotificationList with no auth token or tenant header   (P2; scenario NE-40)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// How: the URL is taken from the logged-in page's own request (the dashboard loads the bell feed,
//   backend/knowledge/e2e_specs/notifications-export.md "Bell data"); the anonymous GET is sent from a NEW Playwright request
//   context (no cookies, no storage, no Authorization, no tenant header) - the "private window / Postman" of the sheet.
// Company: QA Billing General (any; only the logged-in session's URL is needed). Read only.
// QUESTION: notifications-export.md (live 2026-10-12, test_notification_list_without_login_is_refused) saw HTTP status 200 with
//   "httpstatuscode 417" and "Dbinfolinkid is zero" in the BODY; the sheet expects status 417 (not 200) - asserted as the sheet says.
// Not destructive. Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { request as pwRequest } from '@playwright/test';
import type { APIRequestContext } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';

const COMPANY = 'QA Billing General';
const FEED = /notification\/NotificationList\?isForDashboard=true/i;

test('GET notification/NotificationList with no auth token or tenant header',
  { tag: ['@TC_UTIL_106', '@p2', '@utilities', '@notifications'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_106', createsData: false });
  const page = app.page;
  let url = '';
  let anon: APIRequestContext | null = null;
  let status = 0;
  let body = '';
  try {
    await test.step('1. In a logged-in session open DevTools > Network and copy the URL of notification/NotificationList?isForDashboard=true', async () => {
      await app.useCompany(COMPANY);
      const seen = page.waitForRequest((r) => FEED.test(r.url()), { timeout: 60000 });
      await app.goto('/dashboard');
      url = (await seen).url();
      await app.note(`feed URL: ${url}`);
      expect(url, 'the dashboard calls notification/NotificationList?isForDashboard=true').toMatch(FEED);
    });
    await test.step('2. Open a private browser window (not logged in) or Postman', async () => {
      anon = await pwRequest.newContext({ ignoreHTTPSErrors: true, storageState: { cookies: [], origins: [] } });
    });
    await test.step('3. Send a GET to that URL with no Authorization token and no tenant header', async () => {
      const res = await anon!.get(url, { failOnStatusCode: false });
      status = res.status();
      body = await res.text();
    });
    await test.step('4. Read the HTTP status and the response body', async () => {
      await app.note(`anonymous GET: HTTP ${status}; body ${body.slice(0, 300)}`);
      expect(status, 'status 417').toBe(417);
      expect(status, 'not 200').not.toBe(200);
      expect(body, 'message "Dbinfolinkid is zero"').toMatch(/Dbinfolinkid is zero/i);
      let data: unknown = null;
      try { data = (JSON.parse(body) as { Data?: unknown }).Data ?? null; } catch { data = null; }
      const rows = Array.isArray(data) ? data.length : data && typeof data === 'object' ? Object.keys(data).length : 0;
      expect(rows, 'no notification data is returned').toBe(0);
    });
  } finally {
    if (anon) await (anon as APIRequestContext).dispose();
  }
});
