// FE_CR_033: Caption/text setting changed together with a dropdown in one save: both are saved   (P2)
// Expected: Both saved: caption shows Wholesale in the Control Room, item master and batch window; select#ddl5097 = Upper.
// Review: Proper.   Note (CONFLICT): suspected bug - the text box is dropped when changedata has entries (MBC-2591 /
//   MBC-7288); the request body is logged.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2: "QA Grocery" -> QA Billing General (COMPANY_MAP). Item master
//   = Item > Create (Alt+I, F2) shows the rate captions; a batch window is checked only when the company opens one
//   (noted otherwise). Caption and Round off are put back.
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';

test('Caption and dropdown in one save → QA Grocery → note Rate-B caption → Rate-B caption Wholesale + Round off Auto → Upper → Esc → Save → OK → caption Wholesale (Control Room, Item Create), Round off Upper → restore both', { tag: ['@FE_CR_033', '@p2', '@control_room'] }, async ({ app }) => {
  test.setTimeout(1_500_000);
  app.meta({ id: 'FE_CR_033', createsData: true });
  await app.useCompany('QA Grocery');
  await s.ensure(app, 'select#ddl5097', 'Auto');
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
    // close the caption window(s) without leaving the Control Room, then the dropdown, then one save
    for (let i = 0; i < 3 && (await app.page.locator('ngb-modal-window:visible').count()); i++) await s.closeWindow(app);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Cancel"]', { optional: true, insideModal: true, ifText: 'Save Changes ?', note: 'stay in the Control Room (Cancel) when the alert came at the window close' });
    await (await import('../../lib/crUi')).search(app, '');
    await s.set(app, 'select#ddl5097', 'Upper');
    await (await import('../../lib/crUi')).escSave(app, 'FE_CR_033_refresh');
    w.stop();
    await app.note(`save body: ${s.describeSaves(w.calls)}`);
    const cap = await s.readRateB(app);
    await s.open(app);
    const ro = await s.shown(app, 'select#ddl5097');
    await s.closeNoSave(app);
    // Item > Create shows the caption
    await s.home(app);
    await app.press('Alt+i', { note: 'Item List' });
    await app.waitText('Item List');
    await app.sleep(2);
    await app.press('F2', { note: 'Create Item' });
    await app.waitText('Create Item');
    await app.sleep(3);
    const itemHas = await s.sawWithin(app, 'Wholesale', 3000);
    await app.screenshot('FE_CR_033_item_create');
    await app.press('Escape');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await s.home(app);
    await app.note(`after: caption ${JSON.stringify(cap)}, Round off ${ro}, Item Create shows Wholesale: ${itemHas}; batch window: this company opens no batch window for its items (not checked)`);
    expect(cap, 'Control Room: the caption is Wholesale').toBe('Wholesale');
    expect(ro, 'Round off = Upper').toBe('Upper');
    expect(itemHas, 'Item master shows the Wholesale caption').toBe(true);
  } finally {
    // one save puts back the caption, Rate-B (when we switched it on) and Round off: a caption-only change may not be
    // offered for saving (FE_CR_034), the dropdown change makes the 'Save Changes ?' come
    w.stop();
    await s.openRateB(app);
    await s.typeRateB(app, orig || 'Rate-B');
    if (how.enabledByUs || repaired) await s.rateBOff(app);
    for (let i = 0; i < 3 && (await app.page.locator('ngb-modal-window:visible').count()); i++) await s.closeWindow(app);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Cancel"]', { optional: true, insideModal: true, ifText: 'Save Changes ?', note: 'stay in the Control Room (Cancel) when the alert came at the window close' });
    if (!(await app.page.locator('select#ddl5097').isVisible().catch(() => false))) await s.open(app);
    await (await import('../../lib/crUi')).search(app, '');
    if ((await s.shown(app, 'select#ddl5097')) !== 'Auto') await s.set(app, 'select#ddl5097', 'Auto');
    await s.saveSubWindow(app, 'FE_CR_033_restored');
  }
});
