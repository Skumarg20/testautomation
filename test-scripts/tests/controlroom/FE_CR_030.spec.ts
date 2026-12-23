// FE_CR_030: Change a setting and change it back before Esc: no value changes and no other setting is touched   (P2)
// Expected: select#ddl5097 = Auto and all sentinels unchanged. If a save was sent, its changedata nets to Auto
//   (entries applied in order).   Review: Proper.   Note (CONFLICT): a save for a reverted change and an extra
//   history row are a side effect to report - logged, not failed.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist).
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';

test('Change and change back → QA GST Chemist → Round off Auto → Upper → Auto → Esc (Save + OK if asked) → reload → Round off Auto, sentinels unchanged, a sent save nets to Auto → History of the row', { tag: ['@FE_CR_030', '@p2', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_030', createsData: true });
  await app.useCompany('QA GST Chemist');
  await s.ensure(app, 'select#ddl5097', 'Auto');
  await s.open(app);
  const noted = await s.values(app, s.SENTINELS);
  const w = s.watchSaves(app.page);
  await s.set(app, 'select#ddl5097', 'Upper');
  await s.set(app, 'select#ddl5097', 'Auto');
  await app.press('Escape');
  const asked = await s.sawWithin(app, 'Save Changes ?', 4000);
  await app.note(`Esc after the revert: 'Save Changes ?' ${asked ? 'shown: Save clicked' : 'not shown'}`);
  if (asked) {
    await app.click(ui.SAVE_BTN, { insideModal: true });
    await app.waitText('Changes in control room setting, page need to refresh.');
    await app.click(ui.OK_BTN, { insideModal: true });
    await app.sleep(8);
  }
  await app.sleep(2);
  w.stop();
  await app.note(`SIDE EFFECT CHECK: ${s.describeSaves(w.calls)}`);
  await app.reload();
  await s.open(app);
  expect(await s.shown(app, 'select#ddl5097'), 'Round off after the reload').toBe('Auto');
  expect(await s.values(app, s.SENTINELS), 'sentinels unchanged').toEqual(noted);
  if (w.calls.length) {
    const rounds = w.calls.flatMap((c) => c.changeValue).filter((v) => /round/i.test(JSON.stringify(v)));
    await app.note(`the save sent for a reverted change: changeValue ${JSON.stringify(rounds)}`);
    if (rounds.length) expect(JSON.stringify(rounds[rounds.length - 1]), 'the sent change nets to Auto').toMatch(/"newValue":"?Auto/i);
  }
  // Control Room History of the row (side effect: a row for a non-change)
  const hist = await s.history(app, 'select#ddl5097', 'Round off Required in Sale?');
  await app.note(`History today: ${JSON.stringify(hist.slice(0, 6))}`);
  await s.closeNoSave(app);
});
