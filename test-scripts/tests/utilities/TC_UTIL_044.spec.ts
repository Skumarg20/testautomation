// TC_UTIL_044: SyncRequeststatus for a company with no request   (P2; scenario DS-46, API + web Data Sync screen)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Host and body shape: ai-projects e2e/pages/data_sync/sync_api.py and tests/api/data_sync/test_sync_request_api.py
//   (NON-production DataSync host only; no login or token; HTTP 200 with statuscode / message / data in the body, read
//   case-blind). Web screen: ai-projects e2e/pages/data_sync/data_sync_screen.py (/other/datasyncreport, host element
//   app-data-syncreport, status texts from data-syncreport.component.ts:210-216, "Enable Data Sync" on 201).
// Step 3 (web) uses QA Garment, the sheet's example of a QA company that never sent a request. "Enable Data Sync" is
//   NEVER pressed (it writes a permanent request row).
// QUESTION: the web app this suite signs in to may call a different DataSync host than the pre-production one used in
//   steps 1-2, and whether QA Garment never sent a request is not confirmed: step 3 asserts the sheet's expected state.
// Test data: none. Not destructive. Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';

const HOST = 'https://onlineofflinesyncservices.premargbooks.com/v1.1/';
const STATUS_TEXTS = [
  'Your request is pending for approval',
  'Your request has been approved!',
  'Your data sync request is cancelled by Admin',
];

test('SyncRequeststatus for a company with no request', { tag: ['@TC_UTIL_044', '@p2', '@utilities', '@data_sync', '@api'] }, async ({ app, request }) => {
  app.meta({ id: 'TC_UTIL_044', createsData: false });
  const page = app.page;
  let raw: Record<string, unknown> = {};
  let text = '';

  await test.step('1. Send POST <host>/OfflineOnline/SyncRequeststatus with JSON body {"complinkid": 0, "dbinfolinkid": 0} (ids no company has)', async () => {
    const r = await request.post(HOST + 'OfflineOnline/SyncRequeststatus', { data: { complinkid: 0, dbinfolinkid: 0 } });
    expect(r.status(), 'the service answers HTTP 200').toBe(200);
    text = await r.text();
    raw = JSON.parse(text) as Record<string, unknown>;
  });

  await test.step('2. Read statuscode, message and data in the answer body', async () => {
    const field = (k: string) => Object.entries(raw).find(([n]) => n.toLowerCase() === k)?.[1];
    expect(Number(field('statuscode')), `statuscode 201 (answer ${text})`).toBe(201);
    expect(field('data') ?? null, 'data is null (no request found)').toBeNull();
    expect(text, 'no error or exception text in the answer').not.toMatch(/exception|error|stack ?trace|\bat [A-Z]\w+\./i);
  });

  await test.step('3. Optional (web): log in with a QA company that never sent a request (e.g. QA Garment), open the URL /other/datasyncreport and look at the status line and buttons', async () => {
    await app.useCompany('QA Garment');
    await app.goto('/other/datasyncreport');
    const screen = page.locator('app-data-syncreport');
    await expect(page.getByRole('heading', { name: 'Data Sync', exact: true }), 'the Data Sync screen opens').toBeVisible({ timeout: 60_000 });
    await app.sleep(5);                                 // the status line follows two service calls
    await app.screenshot('TC_UTIL_044_data_sync_screen');
    for (const s of STATUS_TEXTS) await expect(screen.getByText(s), `no status text is shown ("${s}")`).toHaveCount(0);
    await expect(screen.getByRole('button', { name: /^\s*Enable\s+Data Sync\s*$/ }), "the 'Enable Data Sync' button is offered").toBeVisible();
    await app.press('Alt+H');                           // leave without pressing Enable
  });
});
