// FE_CR_029: A blank (never set) setting stays blank after an unrelated save and is not filled with a default   (P2)
// Expected: Both stay blank; neither is turned into 'No' or another first option. changedata holds only the Item
//   Opening field.   Review: Proper.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist). Step 3 ('confirm both are blank') is the
//   precondition: when login 2's company has a value there the case cannot be run here (reported, not failed as app).
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';

test('Blank settings stay blank → QA GST Chemist → Enable GST and ddl2005 blank → Item Opening Yes → No → Esc → Save → OK → both still blank, changedata only Item Opening → restore Yes', { tag: ['@FE_CR_029', '@p2', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_029', createsData: true });
  await app.useCompany('QA GST Chemist');
  await s.ensure(app, 'select#ddl4334', 'Yes');
  await s.open(app);
  const before = await s.values(app, ['select#ddl6010', 'select#ddl2005']);
  await app.note(`before: ${JSON.stringify(before)}`);
  if (before['select#ddl6010'] !== '' || before['select#ddl2005'] !== '') {
    throw new Error(`PRECONDITION NOT MET on this login: select#ddl6010 / select#ddl2005 are not blank (${JSON.stringify(before)})`);
  }
  const w = s.watchSaves(app.page);
  await s.set(app, 'select#ddl4334', 'No');
  await ui.escSave(app, 'FE_CR_029_refresh');
  await app.sleep(2);
  w.stop();
  await app.note(s.describeSaves(w.calls));
  await s.open(app);
  expect(await s.values(app, ['select#ddl6010', 'select#ddl2005']), 'both stay blank after the save').toEqual({ 'select#ddl6010': '', 'select#ddl2005': '' });
  expect(w.calls.length, 'one POST Profiler/Save').toBe(1);
  expect(w.calls[0].changedata.length, `changedata holds one entry (${JSON.stringify(w.calls[0].changedata)})`).toBe(1);
  expect(JSON.stringify(w.calls[0].changeValue), 'the entry is Item Opening').toMatch(/Item Opening/i);
  await s.closeNoSave(app);
  await s.restoreUi(app, [['select#ddl4334', 'Yes']]);
});
