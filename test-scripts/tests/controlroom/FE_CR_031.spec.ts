// FE_CR_031: One setting shown under several documents: changing it under Sale Order changes Sale Challan and Sale Bill rows too, nothing else   (P2)
// Expected: All three rows show Inclusive after reload (one field 2354); changedata holds one field.   Review: Proper.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist).
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';

const ROWS = ['select#ddl3022', 'select#ddl3053', 'select#ddl3090'];

test('Shared field under three documents → QA GST Chemist → Calculation Type in Sale (Sale Order, ddl3022) Exclusive → Inclusive → read ddl3053/3090 → Esc → Save → OK → all three Inclusive, changedata one field 2354 → restore Exclusive', { tag: ['@FE_CR_031', '@p2', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_031', createsData: true });
  await app.useCompany('QA GST Chemist');
  await s.ensure(app, 'select#ddl3022', 'Exclusive');
  await s.open(app);
  const start = await s.values(app, ROWS);
  await app.note(`before: ${JSON.stringify(start)}`);
  const w = s.watchSaves(app.page);
  await s.set(app, 'select#ddl3022', 'Inclusive');
  const beforeEsc = await s.values(app, ['select#ddl3053', 'select#ddl3090']);
  await app.note(`before Esc (step 4): ${JSON.stringify(beforeEsc)}`);
  await ui.escSave(app, 'FE_CR_031_refresh');
  await app.sleep(2);
  w.stop();
  await app.note(s.describeSaves(w.calls));
  await s.open(app);
  expect(await s.values(app, ROWS), 'all three rows show Inclusive after the reload').toEqual({ 'select#ddl3022': 'Inclusive', 'select#ddl3053': 'Inclusive', 'select#ddl3090': 'Inclusive' });
  expect(w.calls.length, 'one POST Profiler/Save').toBe(1);
  const fields = [...new Set(w.calls[0].changedata.map((c) => Number(c.fieldId)))];
  expect(fields, `changedata holds one field, 2354 (${JSON.stringify(w.calls[0].changedata)})`).toEqual([2354]);
  await s.closeNoSave(app);
  await s.restoreUi(app, [['select#ddl3022', 'Exclusive']]);
});
