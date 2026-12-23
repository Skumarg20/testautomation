// FE_CR_020: Sale BackDate Billing = No: a sale bill refuses yesterday's date   (P1)
// Expected: Back date not accepted (message as shown by the app).   Review: Proper.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist). Message text from sales/TC_044 (live).
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';

test('Back date refused while the setting is No → QA GST Chemist → Sale BackDate Billing No → Alt+N Sale Bill → date today-1 → Enter → Back Date Billing Not Allowed, date not taken', { tag: ['@FE_CR_020', '@p1', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_020', createsData: false });
  await app.useCompany('QA GST Chemist');
  await s.ensure(app, 'select#ddl4200', 'No');            // QA baseline
  const yesterday = s.day(-1);
  await s.saleBillDate(app, yesterday);
  await app.waitText('Back Date Billing Not Allowed');
  await app.screenshot('FE_CR_020_refused');
  await app.sleep(2);
  expect(await app.page.locator(s.DATE).first().inputValue(), 'the back date is not accepted in the bill date').not.toBe(yesterday);
  await s.home(app);
});
