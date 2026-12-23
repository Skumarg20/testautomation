// FE_CR_028: Digits for M.R.P. (slot 4 field) saved: value kept, the sibling digit settings unchanged, and the M.R.P. box follows it   (P1)
// Expected: select#ddl801 = 5 after reload; ddl803/805/807 still 7; the M.R.P. box accepts at most 5 digits (as the
//   setting says 'Number of digits allowed in M.R.P.').   Review: Proper.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist). Item > Create = Alt+I, F2 (#txtmrp).
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';

const SIB = ['select#ddl803', 'select#ddl805', 'select#ddl807'];

test('Digits for M.R.P. 7 → 5 → QA GST Chemist → Control Room ddl801 7 → 5 → Esc → Save → OK → 801 = 5, 803/805/807 still 7 → Item Create M.R.P. 123456 → at most 5 digits kept → Esc → restore 7', { tag: ['@FE_CR_028', '@p1', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_028', createsData: true });
  await app.useCompany('QA GST Chemist');
  await s.ensure(app, 'select#ddl801', '7');
  for (const c of SIB) await s.ensure(app, c, '7');
  await s.open(app);
  await s.set(app, 'select#ddl801', '5');
  await ui.escSave(app, 'FE_CR_028_refresh');
  await s.open(app);
  expect(await s.shown(app, 'select#ddl801'), 'Digits for M.R.P. after the reload').toBe('5');
  expect(await s.values(app, SIB), 'sibling digit settings unchanged').toEqual({ 'select#ddl803': '7', 'select#ddl805': '7', 'select#ddl807': '7' });
  await s.closeNoSave(app);
  // Item > Create: type 123456 in M.R.P.
  await s.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item' });
  await app.waitText('Create Item');
  await app.sleep(3);
  await app.click('#txtmrp');
  await app.press('Control+a', { target: '#txtmrp' });
  await app.page.locator('#txtmrp').first().pressSequentially('123456', { delay: 80 });
  await app.press('Tab', { target: '#txtmrp' });
  await app.sleep(1.5);
  const mrp = await app.readValue('#txtmrp', 'mrp', { note: 'M.R.P. box after typing 123456' });
  await app.screenshot('FE_CR_028_mrp');
  const digits = (mrp.split('.')[0] || '').replace(/\D/g, '').length;
  expect(digits, `the M.R.P. box accepts at most 5 digits (shows ${JSON.stringify(mrp)})`).toBeLessThanOrEqual(5);
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Close without saving the item' });
  await s.restoreUi(app, [['select#ddl801', '7']]);
});
