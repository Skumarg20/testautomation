// FE_CR_018: Sale Future Date Billing = No: a sale bill refuses tomorrow's date   (P1)
// Expected: 'Future Date Billing Not Allowed' and the date is not accepted.   Review: Proper.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist).
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';

test('Future date refused while the setting is No → QA GST Chemist → Control Room Sale Future Date Billing reads No → Esc → Alt+N Sale Bill → date today+1 → Enter → Future Date Billing Not Allowed, date not taken', { tag: ['@FE_CR_018', '@p1', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_018', createsData: false });
  await app.useCompany('QA GST Chemist');
  await s.ensure(app, 'select#ddl4513', 'No');            // QA baseline (no change when already No)
  await s.open(app);
  expect(await s.shown(app, 'select#ddl4513'), 'Control Room: Sale Future Date Billing').toBe('No');
  await s.closeNoSave(app);
  const tomorrow = s.day(1);
  await s.saleBillDate(app, tomorrow);
  await app.waitText('Future Date Billing Not Allowed');
  await app.screenshot('FE_CR_018_refused');
  await app.sleep(2);
  expect(await app.page.locator(s.DATE).first().inputValue(), 'the future date is not accepted in the bill date').not.toBe(tomorrow);
  await s.home(app);
});
