// FE_CR_003: Change a setting, Esc and choose Don't Save: nothing is sent and the old value stays   (P1, Negative)
// Expected: no Profiler/Save request; select#ddl5097 still Auto after reload.
// Review: Not Proper -> Preeti's steps used: Esc > 'Save Changes' alert > Don't Save; the URL is /dashboard; reload,
//   open the Control Room, Round off = Auto; restore only if it is not Auto. Issue: "the popup has both Cancel and
//   Don't Save" - the alert's buttons are Save, Cancel and Don't Save; this case presses Don't Save (by its text:
//   it has the id btnYes like Save).
// Source: Downloads/control room.xlsx (Control Room, reviewed by Preeti 14-Dec-2026: Proper / Not Proper / Issue columns applied)
// Steps: lib/crUi.ts (live facts of the Control Room screen). Not run yet: the MargBooks login was busy.
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';

test("Don't Save discards a Control Room change → QA GST Chemist → Control Room → Round off Required in Sale? Auto → Lower → Esc → Save Changes ? → Don't Save → dashboard, no Profiler/Save sent → reload → still Auto", { tag: ['@FE_CR_003', '@p1', '@utilities', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_003', createsData: false });
  await app.useCompany('QA GST Chemist');
  await app.ensureSetting('Round off Required in Sale? = Auto');
  await ui.openControlRoom(app);
  const saves: string[] = [];
  const watch = (r: import('@playwright/test').Request) => { if (r.method() === 'POST' && /Profiler\/Save/i.test(r.url())) saves.push(r.url()); };
  app.page.on('request', watch);
  await app.select('select#ddl5097', 'Lower');
  await app.sleep(1);
  ui.changedInUi(app, 'Round off Required in Sale?', 'Lower');      // put back by the teardown if it were saved
  await app.press('Escape');
  await app.waitText('Save Changes ?');
  await app.screenshot('FE_CR_003_alert');
  await app.click(ui.DONT_SAVE_BTN, { insideModal: true });
  await app.sleep(3);
  expect(app.page.url(), "Don't Save leaves to the dashboard").toContain('/dashboard');
  await app.reload();
  await app.sleep(5);
  app.page.off('request', watch);
  expect(saves, 'no POST Profiler/Save').toEqual([]);
  await ui.openControlRoom(app);
  const now = await ui.shown(app.page, 'select#ddl5097');
  ui.changedInUi(app, 'Round off Required in Sale?', now);
  expect(now, 'still Auto after the reload').toBe('Auto');
});
