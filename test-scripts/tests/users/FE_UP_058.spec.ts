// FE_UP_058: Change Power on the Super Admin user is refused   (P2, Negative; Conflict - client-only guard RL-02)
// Expected: 'Super admin role can't be editable'; the power page does not open.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (new). Module: users (User Power). Company QA GST Billing General.
// Nothing is saved. TODO live: where Change Power sits on a user row (a button, or an item of the row's three-dots menu).
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

test("Change Power on Super Admin is refused → User tab → Super Admin user → Change Power → Super admin role can't be editable, /mstr/user-config does not open",
  { tag: ['@FE_UP_058', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_058', createsData: false });
  await app.useCompany(up.COMPANY);
  await up.openUsers(app);
  const row = '//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[normalize-space()="Super Admin"]]';
  await app.click(`xpath=(${row}//div[@col-id])[1]`, { note: 'Select the Super Admin user' });
  await app.click(`xpath=(${row}//button[contains(@class,"mksBtn") or @data-toggle="dropdown"])[1]`, { optional: true, note: 'Row menu (three dots), if any' });
  await app.sleep(1);
  await app.click('xpath=(//*[self::a or self::button][contains(normalize-space(),"Change Power") or contains(@title,"Change Power")][not(ancestor::ngb-modal-window)])[1]', { note: 'Change Power' });
  await app.waitText(up.MSG.superAdmin);
  await app.screenshot('FE_UP_058');
  expect(app.page.url(), 'the power page does not open').not.toMatch(/user-config/i);
  await up.home(app);
});
