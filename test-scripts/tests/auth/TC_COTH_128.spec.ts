// TC_COTH_128: Auto Software logout After 5 Mins shows the lock screen after 5 idle minutes
// Source YAML: test-cases/trades/common_other_e2e.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: auth   Priority: p1   Category: CORE
// Tags: trade:all, settings, session, hand-written, not-run-yet
// Preconditions:
//   - Settings: Auto Software logout = After 5 Mins (Esc -> Save Changes -> Save -> Ok); restore Never in teardown
//   - Manual steps: idle 6 minutes
//   - KB: careportal:296717 (How to set Auto Logout)
// Expected:
//   - Lock screen (PIN boxes or password) appears; work behind it is not visible
// Sources: careportal:296717; backend/knowledge/login.yaml (lock screen)
// FIXME: After the lock screen the test must unlock with the password/PIN to put the setting back; the library has no unlock step and a password must never be typed by a spec; the lock screen texts are not recorded
import { test, expect } from '../../lib/fixtures';

test('Auto logout After 5 Mins → Auto Software logout = After 5 Mins → idle 6 minutes → lock screen (PIN or password); work hidden', { tag: ['@TC_COTH_128', '@p1', '@auth'] }, async ({ app }) => {
  test.fixme(true, 'After the lock screen the test must unlock with the password/PIN to put the setting back; the library has no unlock step and a password must never be typed by a spec; the lock screen texts are not recorded');
  app.meta({ id: 'TC_COTH_128', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.ensureSetting('Auto Software logout = After 5 Mins');
  await app.sleep(360);
});
