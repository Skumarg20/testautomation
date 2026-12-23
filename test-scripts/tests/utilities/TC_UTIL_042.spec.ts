// TC_UTIL_042: POST OfflineOnline/SyncRequestsave with complinkid 0; with dbinfolinkid 0   (P2; scenario DS-44, API only)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Host and body shape: ai-projects e2e/pages/data_sync/sync_api.py (DATA_SYNC_API, save_request / request_status) and
//   tests/api/data_sync/test_sync_request_api.py. The NON-production DataSync host only (never the production one);
//   no login or token (OfflineOnlineController has no [Authorize]); every answer is HTTP 200 with the real result in
//   the body (statuscode / StatusCode, message, data: read case-blind).
// Expected 1 asserts the source's text "branchlinkid" for a missing company id (defect candidate D4: the message should
//   name complinkid) - the sheet's expected value, as written.
// Test data: none. Both calls carry a zero id and are refused before any write. No browser / MargBooks login is used.
// Not destructive. Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { APIRequestContext } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';

const HOST = 'https://onlineofflinesyncservices.premargbooks.com/v1.1/';

type Answer = { statuscode: number; message: string; data: unknown; raw: Record<string, unknown> };

/** POST a JSON body to the DataSync service and read statuscode / message / data whatever their key case. */
async function post(request: APIRequestContext, path: string, body: object): Promise<Answer> {
  const r = await request.post(HOST + path, { data: body });
  expect(r.status(), `${path} answers HTTP 200`).toBe(200);
  const raw = (await r.json()) as Record<string, unknown>;
  const field = (k: string) => Object.entries(raw).find(([n]) => n.toLowerCase() === k)?.[1];
  return { statuscode: Number(field('statuscode')), message: String(field('message') ?? ''), data: field('data') ?? null, raw };
}

test('POST OfflineOnline/SyncRequestsave with complinkid 0; with dbinfolinkid 0',
  { tag: ['@TC_UTIL_042', '@p2', '@utilities', '@data_sync', '@api'] }, async ({ request }) => {
  let a1: Answer;
  let a2: Answer;

  await test.step('1. Send POST <host>/OfflineOnline/SyncRequestsave with JSON body {"complinkid": 0, "dbinfolinkid": 1, "status": 0}', async () => {
    a1 = await post(request, 'OfflineOnline/SyncRequestsave', { complinkid: 0, dbinfolinkid: 1, status: 0 });
  });

  await test.step('2. Read statuscode and message in the answer body', async () => {
    expect(a1.statuscode, `complinkid 0: statuscode 0 (answer ${JSON.stringify(a1.raw)})`).toBe(0);
    expect(a1.message, 'complinkid 0: message exactly "branchlinkid" (defect candidate D4)').toBe('branchlinkid');
  });

  await test.step('3. Send POST <host>/OfflineOnline/SyncRequestsave with JSON body {"complinkid": 1, "dbinfolinkid": 0, "status": 0}', async () => {
    a2 = await post(request, 'OfflineOnline/SyncRequestsave', { complinkid: 1, dbinfolinkid: 0, status: 0 });
  });

  await test.step('4. Read statuscode and message in the answer body', async () => {
    expect(a2.statuscode, `dbinfolinkid 0: statuscode 0 (answer ${JSON.stringify(a2.raw)})`).toBe(0);
    expect(a2.message, 'dbinfolinkid 0: message "Invalid DBInfolinkid"').toBe('Invalid DBInfolinkid');
  });

  await test.step('5. Optional: send POST <host>/OfflineOnline/SyncRequeststatus with {"complinkid": 0, "dbinfolinkid": 1} to confirm no request row was written', async () => {
    for (const ids of [{ complinkid: 0, dbinfolinkid: 1 }, { complinkid: 1, dbinfolinkid: 0 }]) {
      const s = await post(request, 'OfflineOnline/SyncRequeststatus', ids);
      expect(s.statuscode, `no request row for ${JSON.stringify(ids)}: status answers 201 (answer ${JSON.stringify(s.raw)})`).toBe(201);
      expect(s.data, `no request row for ${JSON.stringify(ids)}: no data`).toBeNull();
    }
  });
});
