// FE_CR_034: Caption/text setting changed alone: it is saved and no other setting is reset   (P2)
// Expected: Caption saved; sentinels unchanged.   Review: Proper.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2: "QA Grocery" is not on login 2 -> QA Billing General
//   (COMPANY_MAP QA Grocery=QA Billing General); the Rate-B caption row exists in every business type (KB setting 94/
//   ratebText). The caption box is in the Rate Info window (lib/crSheet2Steps.openRateB); the caption is put back.
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';

const SENT = ['select#ddl5097', 'select#ddl4513', 'select#ddl3063'];

test('Caption alone is saved → QA Grocery → note Rate-B caption and sentinels Round off Auto, Sale Future Date No, Load Pending Challan Selection → Rate-B caption Wholesale → Esc → Save → OK → caption Wholesale, sentinels unchanged → caption back', { tag: ['@FE_CR_034', '@p2', '@control_room'] }, async ({ app }) => {
  test.setTimeout(1_500_000);
  app.meta({ id: 'FE_CR_034', createsData: true });
  await app.useCompany('QA Grocery');
  await s.ensure(app, 'select#ddl5097', 'Auto');
  await s.ensure(app, 'select#ddl4513', 'No');
  await s.ensure(app, 'select#ddl3063', 'Selection');
  await s.open(app);
  const noted = await s.values(app, SENT);
  await s.closeNoSave(app);
  const w = s.watchSaves(app.page);
  const how = await s.openRateB(app);
  const seen = await app.page.locator(s.RATEB).first().inputValue();
  // an earlier broken run (22-Dec-2026 17:05, the box was not cleared) saved "Rate BWholesale" over the default
  // caption 'Rate-B' (KB setting 18: F^^^Rate-B, Rate-B off): that is put back to the default, not kept
  const repaired = /wholesale/i.test(seen) && !/^wholesale$/i.test(seen);
  const orig = repaired ? 'Rate-B' : seen;
  if (repaired) await app.note(`caption ${JSON.stringify(seen)} is left over from an earlier broken run: treated as the default 'Rate-B' (put back at the end, Rate-B off)`);
  await app.note(`Rate-B caption box via ${how.how}; caption now ${JSON.stringify(orig)}${how.enabledByUs ? ' (Rate-B was switched on to show it)' : ''}`);
  try {
    await s.typeRateB(app, 'Wholesale');
    const saved = await s.saveFromWindow(app, 'FE_CR_034_refresh');
    w.stop();
    await app.note(`caption-only change offered for save ('Save Changes ?'): ${saved}; save body: ${s.describeSaves(w.calls)}`);
    const cap = await s.readRateB(app);
    await s.open(app);
    const now = await s.values(app, SENT);
    await s.closeNoSave(app);
    await app.note(`after: caption ${JSON.stringify(cap)}, sentinels ${JSON.stringify(now)}`);
    expect(cap, 'the caption is saved').toBe('Wholesale');
    expect(now, 'sentinels unchanged').toEqual(noted);
  } finally {
    w.stop();
    await s.openRateB(app);
    await s.typeRateB(app, orig || 'Rate-B');
    if (how.enabledByUs || repaired) await s.rateBOff(app);
    await s.saveFromWindow(app, 'FE_CR_034_restored');
  }
});
