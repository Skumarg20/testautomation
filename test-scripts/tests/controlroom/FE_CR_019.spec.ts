// FE_CR_019: Sale Future Date Billing saved as Yes: a sale bill with tomorrow's date saves; restore No   (P1)
// Expected: No future-date alert; the bill saves with tomorrow's date. After restore a new bill refuses the future date again.
// Review: Proper.   Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist): QA_Party_Debtor and
//   QA_Item_GST5 are created (item with a stock batch) when missing (standing test-data rule).
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';

test('Future-date sale bill saves after the Control Room save → QA GST Chemist → Sale Future Date Billing No → Yes → Esc → Save → OK → Sale Bill today+1, QA_Party_Debtor, QA_Item_GST5 x1 → saved → restore No → new bill refuses today+1', { tag: ['@FE_CR_019', '@p1', '@control_room'] }, async ({ app }) => {
  test.setTimeout(1_500_000);
  app.meta({ id: 'FE_CR_019', createsData: true });
  await app.useCompany('QA GST Chemist');
  await s.ensureStockItem(app, 'QA_Item_GST5');
  await s.ensure(app, 'select#ddl4513', 'No');
  await s.open(app);
  await s.set(app, 'select#ddl4513', 'Yes');
  await ui.escSave(app, 'FE_CR_019_refresh');
  const tomorrow = s.day(1);
  await s.saleBillDate(app, tomorrow);
  expect(await s.sawWithin(app, 'Future Date Billing Not Allowed', 3000), 'no future-date alert after the save').toBe(false);
  await s.home(app);
  const no = await s.saveSaleBill(app, tomorrow, 'QA_Party_Debtor', 'QA_Item_GST5', 1);
  await app.note(`Sale bill ${no} saved dated ${tomorrow}`);
  await app.screenshot('FE_CR_019_saved');
  // Restore through the screen, then the future date is refused again
  await s.restoreUi(app, [['select#ddl4513', 'No']]);
  await s.saleBillDate(app, tomorrow);
  await app.waitText('Future Date Billing Not Allowed');
  await app.screenshot('FE_CR_019_after_restore');
  await s.home(app);
});
