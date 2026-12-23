// TC_UTIL_101: Report scheduler: open Create Schedule, Save with an empty name   (P1; scenario NE-35)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screen (ai-projects e2e_specs/notifications-export.md, seen live 12/14-Oct-2026): /other/Schedular-process "Schedule
// Setup": Schedule Name, Report Type preset "Inventory" (disabled), reports Minimum Stock / Maximum Stock, Send To, Email
// preset (disabled), Frequency Daily, To / Cc / Subject, buttons Reset and "Schedule". Form controls (code KB screen
// #c6c2fa9a): SchedulerName, reportType, sendTo, frequency, email, toEmail, bccEmail, subject. Warnings are the app's
// toasts (code Schedular-Process.Component.ts:778-809, texts global.ts:19779-19786).
// Test data: the name QA_Sched_UTIL101_<time>; NOTHING is saved: WorkFlow/SchedulerSave is refused (aborted) and counted
// while the test runs (sheet: "never complete a real save"), and no e-mail is ever typed, so the form always stops at a warning.
// Expected kept from the sheet (expect.soft, so every warning of the order is reported):
//   empty name -> "Please Enter Schedular Name"; name only -> "Please Select Report"; then "Please select Schedule
//   Plateform", "Please select frequency", "Please enter valid Email Id" (spelling as in the app).
// QUESTION: live (ai-projects) Email is preset and Frequency preset to Daily, so after the report is ticked the app may go
// straight to "Please enter valid Email Id"; the sheet's platform / frequency warnings are asserted and fail if so.
// Data notes: company QA GST Billing General (os.COMPANY; "any QA company", trade:all).
// Destructive: no (nothing saved).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const SCHEDULE = 'xpath=//button[normalize-space()="Schedule"]';
const NAME = 'input[formcontrolname="SchedulerName"]';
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

test('Report scheduler: open Create Schedule, Save with an empty name',
  { tag: ['@TC_UTIL_101', '@p1', '@utilities', '@scheduler'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_101', createsData: false });
  const page = app.page;
  const saves: string[] = [];
  const block = async (route: Route) => {
    saves.push(`${route.request().method()} ${route.request().url()}`);
    console.log(`  [blocked] ${route.request().url()} (TC_UTIL_101 never saves a schedule)`);
    return route.abort();
  };
  let said = '';

  try {
    await test.step('1. Log in and open the QA company', async () => {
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
    });

    await test.step('2. Open Schedule Master and click Create Schedule (or /other/Schedular-process)', async () => {
      await app.goto('/other/Schedular-process', { note: 'Create Schedule (/other/Schedular-process)' });
      await app.waitText('Schedule Setup');
      await app.sleep(3);
    });

    await test.step('3. Leave Schedule Name empty', async () => {
      await app.assertValue(NAME, '', { note: 'Schedule Name is empty' });
    });

    await test.step('4. Click Schedule', async () => {
      said = await schedule(app);
    });

    await test.step('5. Read the warning', async () => {
      expect.soft(said, 'empty name: "Please Enter Schedular Name"').toMatch(/Please Enter Schedular Name/i);
    });

    await test.step('6. Type a Schedule Name (QA_Sched_<date>) and click Schedule again', async () => {
      await app.fill(NAME, os.freshName('QA_Sched_UTIL101'), { note: 'Schedule Name' });
      said = await schedule(app);
    });

    await test.step('7. Read the warning', async () => {
      expect.soft(said, 'name only (Report Type preset to Inventory): "Please Select Report"').toMatch(/Please Select Report/i);
    });

    await test.step('8. Fill the next field in order (report, platform, frequency, email) and click Schedule after each, reading the warning', async () => {
      await app.clickText('Minimum Stock', { note: 'Report: Minimum Stock' });
      await app.sleep(1);
      said = await schedule(app);
      expect.soft(said, 'after the report: "Please select Schedule Plateform"').toMatch(/Please select Schedule Plateform/i);
      await app.note('Platform: Email is preset on this screen (nothing to fill)');
      said = await schedule(app);
      expect.soft(said, 'after the platform: "Please select frequency"').toMatch(/Please select frequency/i);
      await app.note('Frequency: Daily is preset on this screen (nothing to fill); e-mail left empty');
      said = await schedule(app);
      expect.soft(said, 'with no e-mail: "Please enter valid Email Id"').toMatch(/Please enter valid Email Id/i);
      expect(saves, 'no WorkFlow/SchedulerSave call while a warning shows; nothing saved').toEqual([]);
      expect(page.url(), 'still on Schedule Setup (nothing saved)').toMatch(/Schedular-process/i);
    });
  } finally {
    await page.unroute(SAVE, block).catch(() => undefined);
  }
  await os.home(app);
});
