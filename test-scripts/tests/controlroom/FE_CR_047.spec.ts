// FE_CR_047: Two users save the SAME setting with different values: the last save wins without an error and history shows both   (P2)
// Expected: Both see Lower; history lists Auto->Upper (A) and Upper->Lower or Auto->Lower (B) with each user.
// Review: Not Proper -> reviewer's steps (column Q) used.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist). A and B are two tabs of ONE login (no
//   second user is created): last-write-wins and the two history rows are checked; the per-user attribution cannot
//   differ with one login and is only noted. History window as utilities/FE_CR_008 (live: newest row first).
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';

const HISTORY_ROWS = 'app-controlroom-history table tbody tr, app-controlroom-history .ag-center-cols-container [role=row]';

test('Same setting saved twice → QA GST Chemist → A and B open the Control Room → A Round off Upper → Save → B Lower → Save → both read Lower → History has the Upper and Lower rows → restore Auto', { tag: ['@FE_CR_047', '@p2', '@control_room'] }, async ({ app }) => {
  test.setTimeout(1_500_000);
  app.meta({ id: 'FE_CR_047', createsData: true });
  await app.useCompany('QA GST Chemist');
  await s.ensure(app, 'select#ddl5097', 'Auto');
  const b = await s.secondTab(app);
  await s.open(app);
  await b.page.bringToFront();
  await s.open(b);
  await app.page.bringToFront();
  await s.set(app, 'select#ddl5097', 'Upper');
  await ui.escSave(app, 'FE_CR_047_A_saved');
  await b.page.bringToFront();
  await b.select('select#ddl5097', 'Lower', { note: 'B: Round off = Lower' });
  s.seenValue(app, 'select#ddl5097', 'Lower');
  await ui.escSave(b, 'FE_CR_047_B_saved');
  // both reload and read
  await s.open(b);
  const vb = await s.shown(b, 'select#ddl5097');
  await s.closeNoSave(b);
  await b.page.close();
  await app.page.bringToFront();
  await app.reload();
  await s.open(app);
  const va = await s.shown(app, 'select#ddl5097');
  // Control Room History of the row
  await ui.search(app, 'Round off Required in Sale?');
  await app.page.locator("xpath=//select[@id='ddl5097']/ancestor::div[contains(@class,'row')][1]").locator('svg:has(title:text-is("History"))').first().click();
  await app.waitText('Control Room History');
  await app.click('xpath=//app-controlroom-history//button[normalize-space()="Apply"]', { insideModal: true, optional: true });
  await app.sleep(3);
  const rows = (await app.page.locator(HISTORY_ROWS).allInnerTexts()).map((r) => r.replace(/\s+/g, ' ').trim()).filter((r) => /Round off/i.test(r));
  await app.screenshot('FE_CR_047_history');
  await app.note(`A reads ${va}, B reads ${vb}; history rows: ${JSON.stringify(rows.slice(0, 6))}`);
  await app.click('xpath=//app-controlroom-history//button[@aria-label="Close"]', { insideModal: true, optional: true });
  await app.press('Escape', { optional: true });
  s.seenValue(app, 'select#ddl5097', va);
  await s.closeNoSave(app);
  await s.restoreUi(app, [['select#ddl5097', 'Auto']]);
  expect({ A: va, B: vb }, 'both see Lower (last save wins)').toEqual({ A: 'Lower', B: 'Lower' });
  expect(rows.length, 'history has at least the two rows').toBeGreaterThanOrEqual(2);
  expect(rows[0], 'newest row: Lower (B)').toContain('Lower');
  expect(rows[1], 'previous row: Upper (A)').toContain('Upper');
});
