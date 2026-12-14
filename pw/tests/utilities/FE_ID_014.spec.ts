// FE_ID_014: User without the 'Invoice Design' role right cannot use Invoice Design
// Source: Downloads/invoice_design_2_reviewed.xlsx (reviewer: "No change - same as Steps")
// Module: utilities (Invoice Designer)   Priority: p2   Type: Security / rights
// Preconditions: supervisor login (the test login); a SECOND QA user QA_User_NoDesign with role QA_Role_NoDesign and its
//   own sign-in. Give it in .env as MB_USER2 / MB_PASS2. Without it the case cannot be run (the check is what that user sees).
// Expected: Invoice Design is not offered to the user under Utilities & Tools; the direct URL /setup/managetemplate may
//   still open (rights are client-side only, KB) - if it does, it is logged.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';

test('User without Invoice Design right → supervisor: Roles > QA_Role_NoDesign > Edit > Utilities & Tools > untick Full for Invoice Design > Save → sign in as QA_User_NoDesign → Utilities & Tools has no Invoice Design → type /setup/managetemplate → result logged',
  { tag: ['@FE_ID_014', '@p2', '@utilities', '@invoice-design'] }, async ({ app, browser }) => {
  app.meta({ id: 'FE_ID_014', createsData: true });
  const user2 = process.env.MB_USER2;
  const pass2 = process.env.MB_PASS2;
  test.skip(!user2 || !pass2, 'BLOCKED (test data): a second QA user login (QA_User_NoDesign with role QA_Role_NoDesign) is needed - set MB_USER2 / MB_PASS2 in .env. The only other user of this organisation (Ajay RAi, role Sales) has no known password.');
  const page = app.page;
  await id.enterCompany(app);

  // 1. Supervisor: Dashboard Settings > User Access & Privileges > Configure > Roles > QA_Role_NoDesign > Edit
  await page.locator('a#aControlRoomSetting').click();
  await page.locator('xpath=//*[normalize-space()="User Access & Privileges"]/ancestor::div[.//button][1]//button[contains(.,"Configure")]').first().click();
  await app.waitText('User List');
  await page.getByText('Roles', { exact: true }).first().click();
  await page.locator('div[row-index]').filter({ hasText: 'QA_Role_NoDesign' }).first().click();
  await page.getByRole('button', { name: /^Edit/ }).first().click();
  await app.waitText('Utilities & Tools');
  //    Menu Utilities & Tools; untick 'Full' for Invoice Design; save
  await page.getByText('Utilities & Tools', { exact: true }).first().click();
  const full = page.locator('div[row-index]').filter({ hasText: 'Invoice Design' }).locator('input[type=checkbox]').first();
  if (await full.isChecked()) await full.click();
  await page.keyboard.press('F10');
  await app.waitText('Role saved successfully');

  // 2. Sign in as QA_User_NoDesign (separate browser) and open Utilities & Tools
  const ctx = await browser.newContext();
  const p2 = await ctx.newPage();
  try {
    await p2.goto(process.env.MARGBOOKS_LOGIN_URL ?? 'https://accounts.margbooks.com');
    await p2.locator('input[type=text], input[type=email]').first().fill(user2!);
    await p2.getByRole('button', { name: /continue|next|login|sign in/i }).first().click();
    await p2.locator('input[type=password]').first().fill(pass2!);
    await p2.getByRole('button', { name: /continue|login|sign in/i }).first().click();
    await p2.waitForURL(/dashboard|company/i, { timeout: 60000 });
    await p2.locator('a', { hasText: 'Utilities & Tools' }).first().click();
    await p2.waitForTimeout(3000);
    expect(await p2.getByText('Invoice Design', { exact: true }).isVisible().catch(() => false), 'Invoice Design is not offered to the user').toBe(false);
    // 3. Direct URL
    await p2.goto(new URL('/setup/managetemplate', page.url()).toString());
    await p2.waitForTimeout(5000);
    const opened = await p2.locator('select#comptype, #txtdatevalidation').first().isVisible().catch(() => false);
    await app.note(`Direct URL /setup/managetemplate for QA_User_NoDesign: ${opened ? 'the screen OPENS (client-side right only - log it)' : 'blocked'}`);
  } finally {
    await ctx.close();
  }
});
