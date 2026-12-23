// FE_CR_023: Partial save survives log-out and log-in: changed value kept, unchanged values kept   (P1)
// Expected: select#ddl5097 = Upper; every sentinel unchanged.   Review: Proper.
// Precondition 'FE_CR_022 done up to the save' is done here: note the sentinels, Round off Auto -> Upper, Esc > Save > OK.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist). Log out / in = the session's cookies
//   are cleared and the user signs in again (app.relogin), then the company is opened again.
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';

test('Partial save survives log-out/in → QA GST Chemist → note sentinels → Round off Auto → Upper → Save → log out → log in → QA GST Chemist → Control Room: Upper, sentinels unchanged → restore Auto', { tag: ['@FE_CR_023', '@p1', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_023', createsData: true });
  await app.useCompany('QA GST Chemist');
  await s.ensure(app, 'select#ddl5097', 'Auto');
  await s.open(app);
  const noted = await s.values(app, s.SENTINELS);
  await app.note(`sentinels noted: ${JSON.stringify(noted)}`);
  await s.set(app, 'select#ddl5097', 'Upper');
  await ui.escSave(app);
  await app.relogin({ note: 'Log out and log in again with the same user' });
  await app.useCompany('QA GST Chemist');
  await s.open(app);
  expect(await s.shown(app, 'select#ddl5097'), 'Round off after log-in').toBe('Upper');
  expect(await s.values(app, s.SENTINELS), 'every sentinel unchanged').toEqual(noted);
  await app.screenshot('FE_CR_023_after_login');
  await s.closeNoSave(app);
  await s.restoreUi(app, [['select#ddl5097', 'Auto']]);
});
