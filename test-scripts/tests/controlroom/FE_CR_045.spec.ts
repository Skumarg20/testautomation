// FE_CR_045: Purchase Future Date Billing saved as Yes lets a purchase bill take tomorrow's date; restore No   (P2)
// Expected: Refused before; accepted after the save.   Review: Not Proper -> reviewer's steps (column Q) used.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist). Purchase bill: Purchase > Bill > Create/F2,
//   Cash Account, Entry Date (as accounting/TC_ACC_058, live).
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';
import * as pur from '../../lib/purchaseSteps';

test('Purchase future date → QA GST Chemist → Purchase Bill today+1 refused → Esc → Purchase Future Date Billing No → Yes → Save → OK → Purchase Bill today+1 accepted → Esc → restore No', { tag: ['@FE_CR_045', '@p2', '@control_room'] }, async ({ app }) => {
  test.setTimeout(1_500_000);
  app.meta({ id: 'FE_CR_045', createsData: false });
  await app.useCompany('QA GST Chemist');
  await s.ensure(app, 'select#ddl4514', 'No');
  const tomorrow = s.day(1);
  await s.purchaseBillDate(app, tomorrow);
  const before = await s.sawWithin(app, 'Not Allowed', 6000);
  await app.screenshot('FE_CR_045_before');
  await pur.leaveBill(app);
  await s.open(app);
  await s.set(app, 'select#ddl4514', 'Yes');
  await ui.escSave(app, 'FE_CR_045_refresh');
  await s.purchaseBillDate(app, tomorrow);
  const after = await s.sawWithin(app, 'Not Allowed', 6000);
  const kept = await app.page.locator(s.PUR_DATE).first().inputValue().catch(() => '');
  await app.screenshot('FE_CR_045_after');
  await pur.leaveBill(app);
  await app.note(`before the save: ${before ? 'refused' : 'accepted'}; after: ${after ? 'refused' : 'accepted'} (Entry Date shows ${kept})`);
  await s.restoreUi(app, [['select#ddl4514', 'No']]);
  expect(before, 'refused before the save').toBe(true);
  expect(after, 'accepted after the save').toBe(false);
  expect(kept, 'the Entry Date keeps tomorrow').toBe(tomorrow);
});
