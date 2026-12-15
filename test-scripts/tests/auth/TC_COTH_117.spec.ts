// TC_COTH_117: Login with a wrong PIN is refused, correct PIN logs in
// Source YAML: test-cases/trades/common_other_e2e.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: auth   Priority: p1   Category: CORE
// Tags: trade:all, negative, auth, hand-written, not-run-yet
// Preconditions:
//   - Data: a test login with PIN set on this browser
//   - Manual steps: Enter PIN wrong -> Sign In; then correct PIN
//   - KB: jira MBC-3311 (incorrect PIN), support MB-23868
// Expected:
//   - Wrong PIN shows an incorrect-PIN error; correct PIN opens the dashboard
// Sources: jira MBC-3311, support MB-23868; backend/knowledge/login.yaml (device PIN)
// FIXME: Needs a dedicated test login with a PIN set on this browser; the shared worker login must not be signed out, and a PIN must never be stored in a spec (no {{config_pin}} exists in the library)
import { test, expect } from '../../lib/fixtures';

test('Wrong PIN refused → Enter PIN wrong → Sign In → incorrect-PIN error → correct PIN → dashboard', { tag: ['@TC_COTH_117', '@p1', '@auth'] }, async ({ app }) => {
  test.fixme(true, 'Needs a dedicated test login with a PIN set on this browser; the shared worker login must not be signed out, and a PIN must never be stored in a spec (no {{config_pin}} exists in the library)');
  app.meta({ id: 'TC_COTH_117', createsData: false });
  await app.useCompany('QA GST Billing General');
});
