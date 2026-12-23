// FE_CR_046: Two users save DIFFERENT settings at the same time: both changes survive   (P1)
// Expected: Both see Upper and No.   Review: Not Proper -> reviewer's steps (column Q) used.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist). No second user is created: A and B are two
//   tabs of the same login in one browser (both screens loaded before any save), which is the same server-side merge
//   the case checks (per-server profile cache, no version check).
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';

test('Concurrent saves of different settings → QA GST Chemist → A and B open the Control Room → A Round off Upper, B Show Internet Speed No → A Save, B Save → log out/in → both Upper and No → restore', { tag: ['@FE_CR_046', '@p1', '@control_room'] }, async ({ app }) => {
  test.setTimeout(1_500_000);
  app.meta({ id: 'FE_CR_046', createsData: true });
  await app.useCompany('QA GST Chemist');
  await s.ensure(app, 'select#ddl5097', 'Auto');
  await s.ensure(app, 'select#ddl4193', 'Yes');
  const b = await s.secondTab(app);
  await s.open(app);
  await b.page.bringToFront();
  await s.open(b);
  // A sets Upper, B sets No
  await app.page.bringToFront();
  await s.set(app, 'select#ddl5097', 'Upper');
  await b.page.bringToFront();
  await b.select('select#ddl4193', 'No', { note: 'B: Show Internet Speed = No' });
  s.seenValue(app, 'select#ddl4193', 'No');
  // A: Esc > Save; within a few seconds B does the same; both OK
  await app.page.bringToFront();
  await app.press('Escape');
  await app.waitText('Save Changes ?');
  await app.click(ui.SAVE_BTN, { insideModal: true });
  await b.page.bringToFront();
  await b.press('Escape');
  await b.waitText('Save Changes ?');
  await b.click(ui.SAVE_BTN, { insideModal: true });
  await b.click(ui.OK_BTN, { insideModal: true, optional: true });
  await app.page.bringToFront();
  await app.click(ui.OK_BTN, { insideModal: true, optional: true });
  await app.sleep(8);
  await b.page.close();
  // A logs out and in; reads both
  await app.relogin({ note: 'A: log out and log in' });
  await app.useCompany('QA GST Chemist');
  await s.open(app);
  const got = await s.values(app, ['select#ddl5097', 'select#ddl4193']);
  s.seenValue(app, 'select#ddl5097', got['select#ddl5097']);
  s.seenValue(app, 'select#ddl4193', got['select#ddl4193']);
  await app.screenshot('FE_CR_046_after');
  await app.note(`after both saves and log-in: ${JSON.stringify(got)}`);
  await s.closeNoSave(app);
  await s.restoreUi(app, [['select#ddl5097', 'Auto'], ['select#ddl4193', 'Yes']]);
  expect(got, 'both changes survive (no lost update)').toEqual({ 'select#ddl5097': 'Upper', 'select#ddl4193': 'No' });
});
