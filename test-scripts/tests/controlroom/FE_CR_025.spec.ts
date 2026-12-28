// FE_CR_025: Settings on tabs that were never opened stay untouched by a save on another tab   (P1)
// Expected: The only difference from the baseline is select#ddl3063 = Automatic; after restore there is no difference.
// Review: Proper.   Notes: if other differences show, check whether they were already different before the test.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist). The capture of all Control Room selects is
//   taken when the screen opens (before the Transaction tab is clicked) and compared after the save and after the
//   restore; differences from config/qa_baseline/qa_gst_chemist.json are logged too.
// Load Pending Challan (ddl3063): the reviewer's 'Automatic' is used when the dropdown offers it; when it does not
//   (seen 22-Dec-2026: only Selection / Not Required), the other offered value 'Not Required' is the change - what
//   is checked (only this setting moves / both changes kept) is the same.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';
import { ROOT } from '../../lib/config';

const TAB = (name: string) => `xpath=//a[not(starts-with(@id,"menu"))][normalize-space()="${name}"]`;

test('Only the changed setting moves → QA GST Chemist → Control Room (capture all selects) → Transaction tab only → Load Pending Challan Selection → Automatic → Esc → Save → OK → capture: only ddl3063 differs → restore Selection → capture: no difference', { tag: ['@FE_CR_025', '@p1', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_025', createsData: true });
  await app.useCompany('QA GST Chemist');
  // the Load Pending Challan row (ddl3063, under Sale Challan) is in the Control Room only while Sale Challan (ddl502)
  // is Yes - live 22-Dec-2026 'not in the page' with it off; FE_CR_042 (ddl502 = Yes) found the row with Automatic offered
  await s.ensure(app, 'select#ddl502', 'Yes');
  await s.ensure(app, 'select#ddl3063', 'Selection');
  await s.open(app);
  const before = await s.allSelects(app);
  const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'backend', 'config', 'qa_baseline', 'qa_gst_chemist.json'), 'utf-8')) as { settings: { css: string; value: string }[] };
  const baseMap: Record<string, string> = {};
  for (const r of base.settings) if (r.css in before) baseMap[r.css] = r.value;
  await app.note(`capture: ${Object.keys(before).length} selects; differing from the baseline file before the test: ${JSON.stringify(s.diff(baseMap, Object.fromEntries(Object.keys(baseMap).map((k) => [k, before[k]]))).slice(0, 20))}`);
  await app.click(TAB('Transaction'), { note: 'Only the Transaction tab' });
  await app.sleep(2);
  // on the Transaction tab Load Pending Challan is in the Sale row's Configure window (live 22-Dec-2026)
  const NEWV = await s.setLoadPendingChallanInSaleWindow(app, 'Automatic', 'Not Required');
  await s.saveSubWindow(app, 'FE_CR_025_refresh');
  await s.open(app);
  const after = await s.allSelects(app);
  // live 24-Dec-2026: select#ddl3140 (label '128') is a second row of the SAME setting, field 140 Load Pending Challan
  // (backend/config/cr_api_map.json: ddl3063 and ddl3140 both field 140), so it follows ddl3063; it is not another setting.
  const map = (JSON.parse(fs.readFileSync(path.join(ROOT, 'backend', 'config', 'cr_api_map.json'), 'utf-8')) as { rows?: Record<string, { field?: number }> }).rows ?? {};
  const sameField = (line: string) => { const css = line.split(':')[0]; return css !== 'select#ddl3063' && map[css]?.field !== undefined && map[css]?.field === map['select#ddl3063']?.field; };
  const d1all = s.diff(before, after);
  const d1 = d1all.filter((l) => !sameField(l));
  await app.note(`differences after the save: ${JSON.stringify(d1all)}` + (d1all.length !== d1.length ? ` (rows of the same field 140 counted once: ${JSON.stringify(d1all.filter(sameField))})` : ''));
  expect(d1, `the only difference is Load Pending Challan = ${NEWV}`).toEqual([`select#ddl3063: Selection -> ${NEWV}`]);
  await s.closeNoSave(app);
  await s.restoreUi(app, [['select#ddl3063', 'Selection']]);
  await s.open(app);
  const back = await s.allSelects(app);
  const d2 = s.diff(before, back);
  await app.note(`differences after the restore: ${JSON.stringify(d2)}`);
  expect(d2, 'after the restore there is no difference').toEqual([]);
  await s.closeNoSave(app);
});
