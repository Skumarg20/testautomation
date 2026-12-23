// TC_COTH_130: Old session token cannot call the API after logout
// Source YAML: test-cases/trades/common_other_e2e.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: auth   Priority: p1   Category: CORE
// Tags: trade:all, security, session, unverified, hand-written, not-run-yet
// Preconditions:
//   - Data: copy the Bearer token from a request, then logout
//   - Manual steps: replay GET area/list with the old token
//   - Open question: re-checked KB - jira:MBC-17917 requires the client to clear session/token/cache on logout, but nothing says the server invalidates the token (JWT lifetime 365 days).
//   - KB: jira:MBC-17917 (Done: session, token and cached state cleared on logout)
// Expected:
//   - API answers 401 / invalid session; no data returned
// Sources: jira:MBC-17917
// FIXME: Logging out the shared worker login is not allowed, the library cannot send a request with a chosen token, and whether the server invalidates the token is an open question (JWT lifetime 365 days)
import { test, expect } from '../../lib/fixtures';

test('Old token after logout → copy the Bearer token → logout → replay GET area/list with it → 401', { tag: ['@TC_COTH_130', '@p1', '@auth'] }, async ({ app }) => {
  test.fixme(true, 'Logging out the shared worker login is not allowed, the library cannot send a request with a chosen token, and whether the server invalidates the token is an open question (JWT lifetime 365 days)');
  app.meta({ id: 'TC_COTH_130', createsData: false });
  await app.useCompany('QA GST Billing General');
});
