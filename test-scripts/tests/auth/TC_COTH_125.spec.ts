// TC_COTH_125: Login from an IP outside the allowed list shows IP Address Not Allowed
// Source YAML: test-cases/trades/common_other_e2e.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: auth   Priority: p1   Category: CORE
// Tags: trade:all, auth, security, hand-written, not-run-yet
// Preconditions:
//   - Settings: User Profile > Add Allowed IP Address with an IP that is not the test machine (dedicated test user only)
//   - Manual steps: sign in as that user; then remove the restriction in teardown
//   - KB: margweblogin app-signin.md (IP Address Not Allowed: Reset IP Address, Remove IP Restriction, Cancel)
// Expected:
//   - Screen 'IP Address Not Allowed' with Reset IP Address, Remove IP Restriction, Cancel; dashboard is not opened
//   - Remove IP Restriction requires 'Verify your identity' OTP
// Sources: margweblogin app-signin.md; backend/knowledge/login.yaml (IP restriction modals)
// FIXME: Needs a dedicated second test user (restricting the shared login would lock everyone out); removing the restriction needs an OTP
import { test, expect } from '../../lib/fixtures';

test('IP outside the allowed list → User Profile allowed IP = another IP → sign in → "IP Address Not Allowed" with Reset IP Address / Remove IP Restriction / Cancel', { tag: ['@TC_COTH_125', '@p1', '@auth'] }, async ({ app }) => {
  test.fixme(true, 'Needs a dedicated second test user (restricting the shared login would lock everyone out); removing the restriction needs an OTP');
  app.meta({ id: 'TC_COTH_125', createsData: true });
  await app.useCompany('QA GST Billing General');
});
