// TC_COTH_127: Auto Software logout = Never does not lock the screen after 30 minutes idle
// Source YAML: test-cases/trades/common_other_e2e.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: auth   Priority: p1   Category: CORE
// Tags: trade:all, settings, session, hand-written, not-run-yet
// Preconditions:
//   - Settings: Control Room > search 'Logout' > Auto Software logout = Never (crawl value)
//   - Manual steps: leave the dashboard idle 30 minutes
//   - KB: support MB-38250, jira MBC-17440 / MBC-17405
//   - Runs over 30 minutes (idle wait 1,830 s); the lock screen text is not recorded, so "no lock" is shown by the next action working
// Expected:
//   - No lock screen and no logout; next click works
// Sources: backend/knowledge/control_room.yaml (Auto Software logout select#ddl312, qa all Never); support MB-38250, jira MBC-17440 / MBC-17405
import { test, expect } from '../../lib/fixtures';

test('Auto Software logout = Never → QA GST Billing General → Auto Software logout = Never → dashboard idle 30 minutes → no lock screen: Item List opens with Alt+I', { tag: ['@TC_COTH_127', '@p1', '@auth'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_127', createsData: false });
  await app.useCompany('QA GST Billing General');
  await app.ensureSetting('Auto Software logout = Never');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Idle 30 minutes and a half
  await app.sleep(1830);
  // Next action works: Item list opens
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.screenshot('TC_COTH_127');
  await app.cleanup(async () => {
    await app.press('Alt+H');
  });
});
