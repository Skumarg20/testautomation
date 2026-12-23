// FE_CR_021: Sale BackDate Billing saved as Yes: a back-dated sale bill saves; restore No   (P1)
// Expected: The back-dated bill saves.
// Review: Proper.   Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist): QA_Party_Debtor and
//   QA_Item_GST5 are created (item with a stock batch) when missing (standing test-data rule).
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';

test('Back-dated sale bill saves after the Control Room save → QA GST Chemist → Sale BackDate Billing No → Yes → Esc → Save → OK → Sale Bill today-1, QA_Party_Debtor, QA_Item_GST5 x1 → saved → restore No', { tag: ['@FE_CR_021', '@p1', '@control_room'] }, async ({ app }) => {
  test.setTimeout(1_500_000);
  app.meta({ id: 'FE_CR_021', createsData: true });
  await app.useCompany('QA GST Chemist');
  await s.ensureStockItem(app, 'QA_Item_GST5');
  await s.ensure(app, 'select#ddl4200', 'No');
  await s.open(app);
  await s.set(app, 'select#ddl4200', 'Yes');
  await ui.escSave(app, 'FE_CR_021_refresh');
  const yesterday = s.day(-1);
  await s.saleBillDate(app, yesterday);
  expect(await s.sawWithin(app, 'Back Date Billing Not Allowed', 3000), 'no back-date alert after the save').toBe(false);
  await s.home(app);
  const no = await s.saveSaleBill(app, yesterday, 'QA_Party_Debtor', 'QA_Item_GST5', 1);
  await app.note(`Sale bill ${no} saved dated ${yesterday}`);
  await app.screenshot('FE_CR_021_saved');
  // Restore through the screen (step 6)
  await s.restoreUi(app, [['select#ddl4200', 'No']]);
});
