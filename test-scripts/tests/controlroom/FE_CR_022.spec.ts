// FE_CR_022: Change only one setting: the request carries only that field and every other setting keeps its value after reload   (P1)
// Expected: Request body: changedata has exactly one entry for the Round-off field (its fieldId, newValue for Upper,
//   index); FieldsData is an empty list. After reload select#ddl5097 = Upper and every sentinel equals its noted value
//   (select#ddl6010 still blank).   Review: Proper.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist). The request body is read by Playwright
//   (the DevTools Network step); the Round-off field is told by the save's changeValue description.
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';

test('Partial save sends one field → QA GST Chemist → Control Room → note sentinels → Round off Required in Sale? Auto → Upper → Esc → Save → OK → Profiler/Save changedata 1 entry, FieldsData [] → reopen: Upper, sentinels unchanged → restore Auto', { tag: ['@FE_CR_022', '@p1', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_022', createsData: true });
  await app.useCompany('QA GST Chemist');
  await s.ensure(app, 'select#ddl5097', 'Auto');
  await s.open(app);
  const noted = await s.values(app, s.SENTINELS);
  await app.note(`sentinels noted: ${JSON.stringify(noted)}`);
  const w = s.watchSaves(app.page);
  await s.set(app, 'select#ddl5097', 'Upper');
  await ui.escSave(app, 'FE_CR_022_refresh');
  await app.sleep(2);
  w.stop();
  await app.note(s.describeSaves(w.calls));
  expect(w.calls.length, 'one POST Profiler/Save').toBe(1);
  const body = w.calls[0];
  expect(body.changedata.length, `changedata has exactly one entry (${JSON.stringify(body.changedata)})`).toBe(1);
  expect(JSON.stringify(body.changeValue), 'the entry is the Round-off field, new value Upper').toMatch(/Round[\s\S]*Upper/i);
  expect(body.fieldsData, 'FieldsData is an empty list').toBe(0);
  await s.open(app);
  expect(await s.shown(app, 'select#ddl5097'), 'Round off after the reload').toBe('Upper');
  expect(await s.values(app, s.SENTINELS), 'every sentinel keeps its noted value').toEqual(noted);
  await app.screenshot('FE_CR_022_after');
  await s.closeNoSave(app);
  await s.restoreUi(app, [['select#ddl5097', 'Auto']]);
});
