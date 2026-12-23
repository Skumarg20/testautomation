// FE_CR_044: An old bill opened in modify keeps the discount settings it was saved with after the Control Room changes   (P3)
// Expected: The old bill keeps its saved settings (no volume-discount column); the new bill shows it.
// Review: Not Proper -> reviewer's steps (column Q) used.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist). The "existing sale bill" is made first when
//   none is known (QA_Party_Debtor, QA_Item_GST5 x1, saved before the change). The volume-discount column is found by
//   the grid's column headers / col-ids containing "vol".
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';
import type { App } from '../../lib/app';

async function volColumns(app: App): Promise<string[]> {
  await app.sleep(2);
  return app.page.evaluate(() => [...document.querySelectorAll('.ag-header-cell')]
    .map((h) => `${h.getAttribute('col-id') || ''}|${((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()}`)
    .filter((t) => /vol/i.test(t)));
}

test('Old bill keeps its settings → QA GST Chemist → note a saved sale bill → Volume Discount 1st? No → Percentage → Save → old bill in modify: no volume-discount column → new bill: column shown → Esc both → restore No', { tag: ['@FE_CR_044', '@p3', '@control_room'] }, async ({ app }) => {
  test.setTimeout(1_500_000);
  app.meta({ id: 'FE_CR_044', createsData: true });
  await app.useCompany('QA GST Chemist');
  await s.ensure(app, 'select#ddl1014', 'No');
  await s.ensureStockItem(app, 'QA_Item_GST5');
  const no = await s.saveSaleBill(app, s.day(0), 'QA_Party_Debtor', 'QA_Item_GST5', 1);
  await app.note(`existing sale bill noted: ${no} (saved with Volume Discount 1st? = No)`);
  await s.open(app);
  await s.set(app, 'select#ddl1014', 'Percentage');
  // live 22-Dec-2026 Save went through but no 'page need to refresh' alert came (the app was back on the dashboard):
  // the save is checked by reading the value back instead of waiting for that alert
  await app.press('Escape');
  await app.waitText('Save Changes ?');
  await app.click(ui.SAVE_BTN, { insideModal: true });
  if (await s.sawWithin(app, 'page need to refresh', 20000)) {
    await app.screenshot('FE_CR_044_refresh');
    await app.click(ui.OK_BTN, { insideModal: true });
    await app.sleep(8);
  } else await app.note("no 'page need to refresh' alert after Save");
  await s.home(app);
  await s.open(app);
  const saved1014 = await s.shown(app, 'select#ddl1014');
  await s.closeNoSave(app);
  expect(saved1014, 'Volume Discount 1st? saved as Percentage').toBe('Percentage');
  await os.openBill(app, no);
  const oldCols = await volColumns(app);
  await app.screenshot('FE_CR_044_old_bill');
  await s.home(app);
  await app.press('Alt+n', { note: 'New Sale Bill' });
  await app.waitText('Party Name');
  await app.sleep(3);
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Party"]]//*[normalize-space()="×"]', { optional: true, insideModal: true });
  const newCols = await volColumns(app);
  await app.screenshot('FE_CR_044_new_bill');
  await s.home(app);
  await app.note(`old bill volume columns ${JSON.stringify(oldCols)}; new bill ${JSON.stringify(newCols)}`);
  await s.restoreUi(app, [['select#ddl1014', 'No']]);
  expect(oldCols, 'the old bill keeps its saved settings (no volume-discount column)').toEqual([]);
  expect(newCols.length, 'the new bill shows the volume-discount column').toBeGreaterThan(0);
});
