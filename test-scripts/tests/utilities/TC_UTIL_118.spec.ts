// TC_UTIL_118: Invoice Design asks for a password before opening Manage Template; a wrong password is refused.   (P2; scenario TD-09)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: lib/invoiceDesign.ts (live 11-Dec-2026: Invoice Design = /setup/managetemplate; the 'Only For Service Provider.' window
//   with one password box #txtdatevalidation, Enter = continue, Esc = leave; asked once per browser session -
//   sessionStorage isSessionExpired, cleared first as FE_ID_001 does; Manage Template = Report Type select#comptype).
// Company: QA Billing General (sheet). Wrong password: wrong123 (sheet). The real password is never typed.
// QUESTION: FE_ID_001 (live) saw no certain message for a wrong password (it only logs what is shown) and Esc taking the user to
//   /dashboard; the sheet expects an error message and the user staying on Utilities & Tools - asserted as the sheet says.
// QUESTION: the message wording is UNVERIFIED (sheet refs): any toast / validation text after the wrong password counts.
// Not destructive. Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';

test('Invoice Design asks for a password before opening Manage Template; a wrong password is refused.',
  { tag: ['@TC_UTIL_118', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_118', createsData: false });
  const page = app.page;
  let said: () => Promise<string> = async () => '';
  await test.step('1. Log in and open company QA Billing General', async () => {
    await id.enterCompany(app, COMPANY);
    await page.evaluate(() => sessionStorage.removeItem('isSessionExpired'));   // a session in which Invoice Design was not opened
  });
  await test.step('2. Click "Utilities & Tools"', async () => {
    await app.goto('/mb/utillity-menu');
    await app.waitText('Invoice Design');
    await app.sleep(2);
  });
  await test.step('3. Click "Invoice Design"; an "Alert" asking for a password appears', async () => {
    await app.click('xpath=(//*[normalize-space(text())="Invoice Design"])[1]', { note: 'Invoice Design' });
    expect(await id.gateShown(page, 15000), 'a window asking for a password appears').toBe(true);
  });
  await test.step('4. Type a wrong password, e.g. wrong123', async () => {
    await page.locator(id.GATE_INPUT).fill('wrong123');
  });
  await test.step('5. Confirm the alert (OK / Enter)', async () => {
    said = os.watchToasts(app);
    await page.locator(id.GATE_INPUT).press('Enter');
    await app.sleep(4);
    await app.screenshot('TC_UTIL_118_wrong');
    await expect(page.locator(id.REPORT_TYPE), 'the "Manage Template" window does NOT open').toBeHidden();
    expect(await page.evaluate(() => sessionStorage.getItem('isSessionExpired')), 'the wrong password does not unlock the session').toBeNull();
    const toast = await said();
    const inline = (await page.locator('.toast-message:visible, .swal2-popup:visible, validation-message .errowMsgNew:visible, ngb-modal-window .text-danger:visible').allInnerTexts()).join(' ').trim();
    await app.note(`Wrong password: toast "${toast}", inline "${inline}"`);
    expect(`${toast} ${inline}`.trim(), 'an error message is shown').not.toBe('');
  });
  await test.step('6. Close the alert with Esc', async () => {
    await page.keyboard.press('Escape');
    await app.sleep(3);
    await expect(page.locator(id.REPORT_TYPE), 'Manage Template is still not open').toBeHidden();
    expect(page.url(), 'the user stays on Utilities & Tools').toContain('/mb/utillity-menu');
  });
  await id.toDashboard(page);
});
