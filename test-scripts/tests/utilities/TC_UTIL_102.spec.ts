// TC_UTIL_102: Scheduler with an invalid To or BCC email   (P2; scenario NE-36)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screen (ai-projects e2e_specs/notifications-export.md, seen live): /other/Schedular-process "Schedule Setup"; form
// controls SchedulerName, toEmail ("Email (Separate emails with a comma)"), bccEmail (code KB screen #c6c2fa9a);
// warning texts global.ts:19779-19786 ("Please enter valid Email Id").
// Test data: name QA_Sched_UTIL102_<time>, report "Minimum Stock", To "qa-not-an-email", then To = qa-sink@example.com
// (a reserved example domain, never a real mailbox) with BCC "qa-not-an-email".
// SAFETY: WorkFlow/SchedulerSave is refused (aborted) and counted while the test runs: even if the app took the form,
// nothing is saved and no mail can be scheduled (sheet: "never complete a real save").
// Data notes: company QA GST Billing General (os.COMPANY; "any QA company", trade:all).
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const SCHEDULE = 'xpath=//button[normalize-space()="Schedule"]';
const NAME = 'input[formcontrolname="SchedulerName"]';
const TO = 'input[formcontrolname="toEmail"]';
const BCC = 'input[formcontrolname="bccEmail"]';
const SAVE = (u: URL) => /workflow\/schedulersave/i.test(u.pathname);

/** Click Schedule and return the app's messages that came after the click. */
async function schedule(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.click(SCHEDULE, { note: 'Schedule' });
  for (let t = 0; t < 12 && !(await toasts()); t++) await app.page.waitForTimeout(500);
  const said = await toasts();
  await app.note(`After Schedule: ${said || '(no message)'}`);
  return said;
}

test('Scheduler with an invalid To or BCC email',
  { tag: ['@TC_UTIL_102', '@p2', '@utilities', '@scheduler'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_102', createsData: false });
  const page = app.page;
  const saves: string[] = [];
  const block = async (route: Route) => {
    saves.push(`${route.request().method()} ${route.request().url()}`);
    console.log(`  [blocked] ${route.request().url()} (TC_UTIL_102 never saves a schedule)`);
    return route.abort();
  };

  try {
    await test.step('1. Open Create Schedule (Schedule Setup screen)', async () => {
      await page.route(SAVE, block);
      await app.useCompany(os.COMPANY);
      await os.home(app);
      // a service worker would send the app's calls past page.route (ai-projects N5): unregister it and reload first
      await page.evaluate(async () => {
        const sw = navigator.serviceWorker;
        if (sw) for (const r of await sw.getRegistrations()) await r.unregister();
      }).catch(() => undefined);
      await app.reload({ note: 'Reload: the page is no longer served by the service worker' });
      await os.home(app);
      await app.goto('/other/Schedular-process', { note: 'Create Schedule' });
      await app.waitText('Schedule Setup');
      await app.sleep(3);
    });

    await test.step('2. Type a Schedule Name (QA_Sched_<date>)', async () => {
      await app.fill(NAME, os.freshName('QA_Sched_UTIL102'), { note: 'Schedule Name' });
    });

    await test.step('3. Tick the report "Minimum Stock"', async () => {
      await app.clickText('Minimum Stock', { note: 'Report: Minimum Stock' });
      await app.sleep(1);
    });

    await test.step('4. Keep platform Email and frequency Daily (preset)', async () => {
      await app.assertText('Daily', { note: 'frequency Daily is shown' });
    });

    await test.step('5. In To ("Email (Separate emails with a comma)") type qa-not-an-email', async () => {
      await app.fill(TO, 'qa-not-an-email', { note: 'To: an invalid address' });
    });

    await test.step('6. Click Schedule and read the warning', async () => {
      const said = await schedule(app);
      expect(said, 'invalid To: "Please enter valid Email Id"').toMatch(/Please enter valid Email Id/i);
      expect(saves, 'no WorkFlow/SchedulerSave call').toEqual([]);
    });

    await test.step('7. Correct To to a valid QA address, type an invalid BCC address, click Schedule again', async () => {
      await app.fill(TO, 'qa-sink@example.com', { note: 'To: a valid test address (example.com)' });
      await app.fill(BCC, 'qa-not-an-email', { note: 'BCC: an invalid address' });
      const said = await schedule(app);
      expect(said, 'invalid BCC: the same warning "Please enter valid Email Id"').toMatch(/Please enter valid Email Id/i);
      expect(saves, 'no WorkFlow/SchedulerSave call; nothing saved').toEqual([]);
    });
  } finally {
    await page.unroute(SAVE, block).catch(() => undefined);
  }
  await os.home(app);
});
