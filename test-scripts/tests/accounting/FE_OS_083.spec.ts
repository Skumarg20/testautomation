// FE_OS_083: User without 'Receivable - Ledger Wise' right cannot open the receivable outstanding   (P2, Permission)
// Expected: menu item absent / access denied; payable still follows its own right
// BLOCKED (sheet, Verified in App): a second test user is needed - the test is skipped until one exists.
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General. Precondition: a SECOND MargBooks user (QA_SECOND_USER / QA_SECOND_PASS in .env) whose role has
// 'Outstanding: Receivable' off and 'Outstanding: Payable' on (backend/knowledge/accounts.yaml role_right_titles). The second user signs in
// in its own browser context with the normal sign-in (lib/auth.ts login) so the main login is not touched.
// TODO live: the role-right names; how the Reports menu lists Outstanding Receivable; the denial text.
import { test, expect } from '../../lib/fixtures';
import { login } from '../../lib/auth';
import { settings } from '../../lib/config';
import * as os from '../../lib/outstandingSteps';

test('Receivable right off hides the report → sign in as the second user (Receivable right off) → Reports: no Outstanding Receivable → Alt+O → access denied / not opened → Outstanding Payable still opens (its own right)',
  { tag: ['@FE_OS_083', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  test.skip(true, 'Blocked: second test user needed (sheet "Verified in App": Blocked)');
  app.meta({ id: 'FE_OS_083', createsData: false });
  await app.useCompany(os.COMPANY);
  const user = process.env.QA_SECOND_USER ?? '';
  const pass = process.env.QA_SECOND_PASS ?? '';
  test.skip(!user || !pass, 'QA_SECOND_USER / QA_SECOND_PASS are not set');

  // 1. Sign in as the second user in a separate context
  const browser = app.page.context().browser()!;
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const keep = { USER: settings.USER, PASSWORD: settings.PASSWORD, PIN: settings.PIN };
  try {
    Object.assign(settings, { USER: user, PASSWORD: pass, PIN: '' });
    await login(page);
  } finally {
    Object.assign(settings, keep);
  }
  // TODO live: choose QA GST Billing General for the second user (company picker after sign-in)

  // 2. Reports menu: no Outstanding Receivable
  await page.goto(`${settings.BASE_URL}/dashboard`);
  await page.waitForTimeout(4000);
  await page.keyboard.press('Alt+o');
  await page.waitForTimeout(4000);
  const body = await page.innerText('body');
  await page.screenshot({ path: test.info().outputPath('FE_OS_083_receivable.png') });
  await app.note(`Second user, Alt+O: url ${page.url()}; text ${body.slice(0, 200)}`);
  expect(/outstanding\/receivable/i.test(page.url()) && !/not authori[sz]ed|access denied|permission/i.test(body),
    'Outstanding Receivable does not open for the user without the right').toBe(false);

  // payable follows its own right
  await page.goto(`${settings.BASE_URL}/report/outstanding/payable`);
  await page.waitForTimeout(5000);
  const pay = await page.innerText('body');
  await page.screenshot({ path: test.info().outputPath('FE_OS_083_payable.png') });
  expect(pay, 'payable still opens').not.toMatch(/not authori[sz]ed|access denied|permission/i);
  await ctx.close();
});
