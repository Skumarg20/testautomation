// TC_UTIL_029: POST OfflineOnline/UservalidateforO2DM with blank branch code   (P2; data-sync-offline DS-31)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// API test (no browser screen). Host: the PRE-PRODUCTION DataSync service (environment.preprod.ts DataSync + v1.1/),
// https://onlineofflinesyncservices.premargbooks.com/v1.1/ as ai-projects pages/data_sync/sync_api.py; never production.
// Body keys as that file (from OfflineOnlineController.cs:36-56): emailid, branchcode, paswwrod (sic).
// The controller has no [Authorize]; the answer carries its own StatusCode in the body (HTTP 200).
// Test account e-mail = the run's login user (settings.USER); the password is a dummy ("any password").
// Expected 3 (no OTP sent, nothing synced): the blank branch code is refused at :54-56, before the OTP step; the answer
// is checked to carry no data. QUESTION: no sources say how to observe "no OTP" from outside.
// Not destructive (a refused validation call writes nothing).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import { settings } from '../../lib/config';

const DATA_SYNC_API = 'https://onlineofflinesyncservices.premargbooks.com/v1.1/';

const field = (body: Record<string, unknown>, key: string): unknown =>
  Object.entries(body).find(([k]) => k.toLowerCase() === key)?.[1];

test('POST OfflineOnline/UservalidateforO2DM with blank branch code',
  { tag: ['@TC_UTIL_029', '@p2', '@utilities', '@data-sync', '@api'] }, async ({ app, request }) => {
  app.meta({ id: 'TC_UTIL_029', createsData: false });
  let body: Record<string, unknown> = {};
  let status = 0;

  await test.step('1-3. Create a POST request to OfflineOnline/UservalidateforO2DM on the DataSync host; Body: e-mail of the test account, any password, branch code empty (""); send it', async () => {
    expect(DATA_SYNC_API, 'pre-production host only').toMatch(/premargbooks\.com/);
    expect(settings.USER, 'the test account e-mail').toMatch(/@/);
    const res = await request.post(`${DATA_SYNC_API}OfflineOnline/UservalidateforO2DM`, {
      data: { emailid: settings.USER, branchcode: '', paswwrod: 'not-used' },
      timeout: 60000,
    });
    status = res.status();
    body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  });

  await test.step('4. Read the JSON answer', async () => {
    await app.note(`HTTP ${status}; answer ${JSON.stringify(body).slice(0, 400)}`);
    expect(status, 'the service answered (HTTP 200, status in the body)').toBe(200);
    // Expected 1
    expect(Number(field(body, 'statuscode')), 'StatusCode 0').toBe(0);
    // Expected 2
    expect(String(field(body, 'message') ?? ''), 'Message "Invalid branchcode"').toBe('Invalid branchcode');
    // Expected 3: refused before any OTP / sync: no data in the answer
    const data = field(body, 'data');
    expect(data === null || data === undefined || data === '' || (Array.isArray(data) && !data.length), 'no OTP / sync data in the answer').toBe(true);
  });
});
