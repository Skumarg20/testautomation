// FE_CR_048: A screen loaded before another user's save does not undo that save when it saves its own change   (P1)
// Expected: select#ddl4193 stays No (B's save) and the caption is A's new text.
// Review: Not Proper -> reviewer's steps (column Q) used; [SELECTOR NEEDED] for the caption = the Rate-B caption box of
//   the Rate Info window (lib/crSheet2Steps.openRateB).
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2: "QA Grocery" -> QA Billing General (COMPANY_MAP). A and B
//   are two tabs of the same login (no second user is created); A's screen is loaded before B's save.
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';

test('Stale screen does not undo another save → QA Grocery → A opens the Control Room → B: Show Internet Speed Yes → No → Save → A (no reload): Rate-B caption only → Save → reload: Show Internet Speed No, caption A\'s text → restore', { tag: ['@FE_CR_048', '@p1', '@control_room'] }, async ({ app }) => {
  test.setTimeout(1_500_000);
  app.meta({ id: 'FE_CR_048', createsData: true });
  await app.useCompany('QA Grocery');
  await s.ensure(app, 'select#ddl4193', 'Yes');
  const orig = await s.readRateB(app);
  const text = 'QA Wholesale';
  // A opens the Control Room and leaves it open
  await s.open(app);
  // B opens it, sets Show Internet Speed No, saves
  const b = await s.secondTab(app);
  await s.open(b);
  await b.select('select#ddl4193', 'No', { note: 'B: Show Internet Speed = No' });
  s.seenValue(app, 'select#ddl4193', 'No');
  await ui.escSave(b, 'FE_CR_048_B_saved');
  await b.page.close();
  // A (no reload): only the Rate-B caption
  await app.page.bringToFront();
  const w = s.watchSaves(app.page);
  let how = { how: '', enabledByUs: '' };
  try {
    how = await s.openRateB(app);   // the Control Room is already open: openRateB does not reload it
    await s.typeRateB(app, text);
    await s.saveFromWindow(app, 'FE_CR_048_A_saved');
    w.stop();
    await app.note(`A's save: ${s.describeSaves(w.calls)}`);
    await app.reload();
    await s.open(app);
    const speed = await s.shown(app, 'select#ddl4193');
    s.seenValue(app, 'select#ddl4193', speed);
    await s.closeNoSave(app);
    const cap = await s.readRateB(app);
    await app.note(`after: Show Internet Speed ${speed}, caption ${JSON.stringify(cap)}`);
    expect(speed, "Show Internet Speed stays No (B's save)").toBe('No');
    expect(cap, "the caption is A's new text").toBe(text);
  } finally {
    w.stop();
    await s.restoreUi(app, [['select#ddl4193', 'Yes']]);
    await s.openRateB(app);
    await s.typeRateB(app, orig || 'Rate-B');
    if (how.enabledByUs) await app.select('[data-mb-ratebsel="1"]', 'No', { insideModal: true, optional: true, note: 'Rate-B off again' });
    await s.saveFromWindow(app, 'FE_CR_048_restored');
  }
});
