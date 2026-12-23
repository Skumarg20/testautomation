// FE_CR_038: Reload (F5), close the tab or log out with an unsaved change: old value kept   (P2)
// Expected: select#ddl4513 = No after each try; a new Sale Bill still refuses a future date.
// Review: Not Proper -> reviewer's steps (column Q) used (F5, then log out from the header and log in).
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA GST Chemist). Log out / in: the profile menu's Logout
//   when found in the header, else the session is ended (cookies cleared) and the user signs in again.
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';

test('Unsaved change is dropped → QA GST Chemist → Sale Future Date Billing No → Yes → F5 → reopen: No → Yes → log out → log in → reopen: No → new Sale Bill refuses today+1', { tag: ['@FE_CR_038', '@p2', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'FE_CR_038', createsData: false });
  await app.useCompany('QA GST Chemist');
  await s.ensure(app, 'select#ddl4513', 'No');
  await s.open(app);
  await s.set(app, 'select#ddl4513', 'Yes');
  await app.press('F5', { note: 'F5 with the change not saved' });
  await app.page.waitForLoadState('domcontentloaded').catch(() => undefined);
  await app.sleep(6);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'any reload question: Yes' });
  await s.open(app);
  const afterF5 = await s.shown(app, 'select#ddl4513');
  s.seenValue(app, 'select#ddl4513', afterF5);
  expect(afterF5, 'Sale Future Date Billing after F5').toBe('No');
  await s.set(app, 'select#ddl4513', 'Yes');
  // log out from the header (profile menu), then log in
  const out = app.page.locator('xpath=//*[self::a or self::button or self::span][normalize-space()="Logout" or normalize-space()="Log Out" or normalize-space()="Sign Out"]').first();
  if (!(await out.isVisible().catch(() => false))) {
    await app.click('xpath=(//header//img[contains(@class,"rounded") or contains(@src,"user") or contains(@class,"profile")] | //a[contains(@class,"profile") or contains(@id,"profile")])[1]', { optional: true, note: 'Header profile menu' });
    await app.sleep(1.5);
  }
  if (await out.isVisible().catch(() => false)) {
    await out.click();
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'Logout: Yes' });
    await app.sleep(5);
    await app.note('Logged out from the header');
  } else {
    await app.note('No Logout entry found in the header: the session is ended and signed in again (app.relogin)');
  }
  await app.relogin({ note: 'Log in again' });
  await app.useCompany('QA GST Chemist');
  await s.open(app);
  const afterLogin = await s.shown(app, 'select#ddl4513');
  s.seenValue(app, 'select#ddl4513', afterLogin);
  expect(afterLogin, 'Sale Future Date Billing after log out / log in').toBe('No');
  await s.closeNoSave(app);
  await s.saleBillDate(app, s.day(1));
  await app.waitText('Future Date Billing Not Allowed');
  await app.screenshot('FE_CR_038_refused');
  await s.home(app);
});
