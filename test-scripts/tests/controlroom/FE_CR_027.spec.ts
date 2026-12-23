// FE_CR_027: Several controls in one save: two dropdowns set to their 'off' options are both kept   (P2)
// Expected: changedata has two entries; after reload select#ddl5097 = None and select#ddl3063 = Not Required (the
//   'off' choices are saved, not dropped as empty).   Review: Proper.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist).
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';

test("Two 'off' options in one save → QA GST Chemist → Round off Auto → None, Load Pending Challan Selection → Not Required → Esc → Save → OK → changedata 2 entries → reopen: None and Not Required → restore", { tag: ['@FE_CR_027', '@p2', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_027', createsData: true });
  await app.useCompany('QA GST Chemist');
  await s.ensure(app, 'select#ddl5097', 'Auto');
  await s.ensure(app, 'select#ddl3063', 'Selection');
  await s.open(app);
  const w = s.watchSaves(app.page);
  await s.set(app, 'select#ddl5097', 'None');
  await s.set(app, 'select#ddl3063', 'Not Required');
  await ui.escSave(app, 'FE_CR_027_refresh');
  await app.sleep(2);
  w.stop();
  await app.note(s.describeSaves(w.calls));
  expect(w.calls.length, 'one POST Profiler/Save').toBe(1);
  expect(w.calls[0].changedata.length, `changedata has two entries (${JSON.stringify(w.calls[0].changedata)})`).toBe(2);
  await s.open(app);
  expect(await s.shown(app, 'select#ddl5097'), 'Round off after the reload').toBe('None');
  expect(await s.shown(app, 'select#ddl3063'), 'Load Pending Challan after the reload').toBe('Not Required');
  await app.screenshot('FE_CR_027_after');
  await s.closeNoSave(app);
  await s.restoreUi(app, [['select#ddl5097', 'Auto'], ['select#ddl3063', 'Selection']]);
});
