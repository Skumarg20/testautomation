// FE_CR_036: Esc with no change closes the Control Room without the Save Changes alert and without a save   (P2)
// Expected: No 'Save Changes' alert, no POST Profiler/Save.   Review: Proper.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist).
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';

const TAB = (name: string) => `xpath=//a[not(starts-with(@id,"menu"))][normalize-space()="${name}"]`;

test('Esc with nothing changed → QA GST Chemist → Control Room → click General, Transaction, search Round, clear → Esc → no Save Changes alert, no Profiler/Save', { tag: ['@FE_CR_036', '@p2', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_036', createsData: false });
  await app.useCompany('QA GST Chemist');
  await s.open(app);
  const w = s.watchSaves(app.page);
  await app.click(TAB('General'));
  await app.sleep(1.5);
  await app.click(TAB('Transaction'));
  await app.sleep(1.5);
  await ui.search(app, 'Round');
  await ui.search(app, '');
  await app.press('Escape');
  const alert = await s.sawWithin(app, 'Save Changes ?', 4000);
  await app.screenshot('FE_CR_036_after_esc');
  if (alert) await app.click(ui.DONT_SAVE_BTN, { insideModal: true });   // never save
  await app.sleep(3);
  w.stop();
  expect(alert, "no 'Save Changes' alert").toBe(false);
  expect(w.calls.length, `no POST Profiler/Save (${s.describeSaves(w.calls)})`).toBe(0);
});
