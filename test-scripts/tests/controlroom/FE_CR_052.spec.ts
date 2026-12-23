// FE_CR_052: Enabling a setting that used to give an 'undefined' error saves cleanly (regression)   (P2)
// Expected: No 'undefined' error; the value is saved.   Review: Not Proper -> reviewer's steps (column Q) used: store
//   the M.R. Master row's value, set Yes, save, read, restore the stored value.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist). [SELECTOR NEEDED] filled: the row
//   'M.R.Master' is select#ddl56 (config/qa_baseline/qa_gst_chemist.json, field 56).
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';

test("M.R. Master Yes saves cleanly → QA GST Chemist → store M.R.Master (ddl56) → search 'M.R.' → Yes → Esc → Save → OK, no 'undefined' → reload: Yes → restore the stored value", { tag: ['@FE_CR_052', '@p2', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_052', createsData: true });
  await app.useCompany('QA GST Chemist');
  await s.open(app);
  await ui.search(app, 'M.R.');
  const stored = await s.shown(app, 'select#ddl56');
  await app.note(`M.R.Master stored value: ${stored}`);
  await s.ensure(app, 'select#ddl56', stored);        // recorded for the put-back
  if (stored === 'Yes') {
    await s.closeNoSave(app);
    await s.ensure(app, 'select#ddl56', 'No');          // so the case can switch it to Yes; put back at the end
    await s.open(app);
    await ui.search(app, 'M.R.');
  }
  const texts: string[] = [];
  const grab = setInterval(() => {
    app.page.locator('.toast-message, .toast-title, [class*="toast"], ngb-modal-window').allInnerTexts()
      .then((t) => { for (const x of t.map((y) => y.replace(/\s+/g, ' ').trim()).filter(Boolean)) if (!texts.includes(x)) texts.push(x); })
      .catch(() => undefined);
  }, 400);
  try {
    await s.set(app, 'select#ddl56', 'Yes');
    await ui.escSave(app, 'FE_CR_052_refresh');
  } finally {
    clearInterval(grab);
  }
  await app.note(`messages during the save: ${JSON.stringify(texts.slice(0, 8))}`);
  await s.open(app);
  await ui.search(app, 'M.R.');
  const now = await s.shown(app, 'select#ddl56');
  await s.closeNoSave(app);
  await s.restoreUi(app, [['select#ddl56', stored]]);
  expect(texts.join(' | '), "no 'undefined' error").not.toMatch(/\bundefined\b/i);
  expect(now, 'M.R.Master saved as Yes').toBe('Yes');
});
