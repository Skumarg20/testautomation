// TC_COTH_134: User Profile shows personal information, e-mail, mobile and security sections   (P3)
// Source: test-cases/trades/common_other_e2e.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screen (code KB, newmarg-webangular20 system-kb/modules/admin.md user-profile; user-profile.component.ts):
// /support/user-profile (UserProfileComponent): headings 'User Profile', 'Personal Information', 'Email Address',
// 'Mobile Numbers'; labels First Name, Last Name, Nick Name, Gender, Country/Region, State, Language, Time Zone (form
// controls firstName, lastName, nickName, gender, language, timeZone); buttons Edit, Add Email, Set as Primary Email,
// Add Mobile, Set as Primary number, Change Password, Add Allowed IP Address; MFA toggle (onToggleMFA ->
// User/ToggleUserMFA). Profile button #dropdownMenuButton and its card 'Edit' #txtUsrProfile: live (TC_AUTH_030).
// QUESTION: the sheet's 'User Profile' entry of the Profile menu is taken as the card's Edit button (#txtUsrProfile);
// the URL /user-profile is asserted.
// SAFETY: nothing is clicked on the page except to reach a section; every profile-changing request (MFA toggle,
// IP address save, phone / e-mail add, a profile update) is aborted by a route guard and the test asserts none was sent.
// Test data: none. Company: QA Billing General (sheet). Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import type { Locator } from '@playwright/test';
import * as up from '../../lib/userPowerSteps';

const WRITE = /ToggleUserMFA|SaveIPAdressMaster|AddOrReadPhoneForMFA|ReadUpdateUserProfileData|Savepatientdetails|SendOtp|GenerateOtp|SendMail|SendSms|whatsapp/i;
const PERSONAL = ['First Name', 'Last Name', 'Nick Name', 'Gender', 'Country/Region', 'State', 'Language', 'Time Zone'];
const CONTROLS = ['firstName', 'lastName', 'nickName', 'gender', 'language', 'timeZone'];

/** Abort every request that could change the profile (reads pass); returns the URLs that were attempted. */
async function blockWrites(app: App): Promise<() => string[]> {
  const hits: string[] = [];
  await app.page.route(WRITE, async (route) => {
    const r = route.request();
    const t = r.resourceType();
    // ReadUpdateUserProfileData / AddOrReadPhoneForMFA also read (flag R / 'read'): only an update is a change
    const body = r.postData() || '';
    const isRead = /ReadUpdateUserProfileData|AddOrReadPhoneForMFA/i.test(r.url()) && !/"(?:flag|type|requestType)"\s*:\s*"(?:U|update)"/i.test(body);
    if ((t !== 'xhr' && t !== 'fetch') || r.method() === 'GET' || isRead) { await route.continue(); return; }
    hits.push(`${r.method()} ${r.url()}`);
    await route.abort();
  });
  return () => hits;
}

/** Values of the Personal Information controls (form control names from the code). */
async function personal(app: App): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const c of CONTROLS) {
    const el = app.page.locator(`[formcontrolname="${c}"]`).first();
    out[c] = (await el.count()) ? ((await el.inputValue().catch(async () => (await el.innerText().catch(() => '')))) || '').trim() : '';
  }
  return out;
}

/** Bring a section into view (scroll; when the section is a left-menu tab, click its name). */
async function showSection(app: App, heading: RegExp): Promise<Locator> {
  const h = app.page.getByText(heading).first();
  await h.scrollIntoViewIfNeeded();
  await h.click();   // ActivateMenu on a left-menu tab; harmless on a heading
  await app.sleep(1.5);
  return h;
}

test('User Profile shows personal information, e-mail, mobile and security sections',
  { tag: ['@TC_COTH_134', '@p3', '@users', '@user-profile'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_134', createsData: false });
  const page = app.page;
  let sent: () => string[] = () => [];
  let before: Record<string, string> = {};
  try {
    await test.step('1. Click the Profile menu (top right)', async () => {
      await app.useCompany(up.COMPANY_2);
      sent = await blockWrites(app);
      await app.click('#dropdownMenuButton', { note: 'Profile button' });
      await expect(page.locator('#txtUsrProfile').first(), 'the profile card opens').toBeVisible({ timeout: 15000 });
    });

    await test.step("2. Click 'User Profile' (route /user-profile)", async () => {
      await app.click('#txtUsrProfile', { note: 'User Profile (card Edit)' });
      await expect(page, 'route /user-profile').toHaveURL(/user-profile/i, { timeout: 60000 });
      await app.waitText('User Profile');
    });

    await test.step('3. Read the Personal Information fields', async () => {
      await showSection(app, /Personal Information/i);
      for (const l of PERSONAL) await expect(page.getByText(l, { exact: true }).first(), `Personal information: '${l}'`).toBeVisible();
      await expect(page.locator('xpath=(//*[self::button or self::a][normalize-space()="Edit"])[1]'), "Personal information has an 'Edit' button").toBeVisible();
      before = await personal(app);
      await app.note(`Personal Information: ${JSON.stringify(before)}`);
      await app.screenshot('TC_COTH_134_personal');
    });

    await test.step('4. Scroll to the E-mail and Mobile sections', async () => {
      await showSection(app, /Email Address/i);
      await expect(page.getByText(/Add Email/i).first(), "E-mail: 'Add Email'").toBeVisible();
      await expect(page.getByText(/Set as Primary Email/i).first(), "E-mail: 'Set as Primary Email'").toBeVisible();
      await showSection(app, /Mobile Numbers/i);
      await expect(page.getByText(/Add Mobile/i).first(), "Mobile: 'Add Mobile'").toBeVisible();
      await expect(page.getByText(/Set as Primary number/i).first(), "Mobile: 'Set as Primary number'").toBeVisible();
      await app.screenshot('TC_COTH_134_email_mobile');
    });

    await test.step('5. Scroll to the Security section', async () => {
      await showSection(app, /^\s*Security\s*$/i);
      await expect(page.getByText(/Change Password/i).first(), "Security: 'Change Password'").toBeVisible();
      await expect(page.getByText(/Add Allowed IP Address/i).first(), "Security: 'Add Allowed IP Address'").toBeVisible();
      // QUESTION: the MFA toggle's label is not in the KB; matched on 'MFA' / 'Multi-Factor' (onToggleMFA in the code)
      await expect(page.getByText(/\bMFA\b|Multi[- ]?Factor/i).first(), 'Security: MFA toggle').toBeVisible();
      await app.screenshot('TC_COTH_134_security');
    });

    await test.step('6. Close with Esc without editing', async () => {
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(2);
      if (await page.locator('ngb-modal-window:visible #btnNo').count()) await app.click('ngb-modal-window:visible #btnNo', { insideModal: true, note: 'Do not save' });
      expect(sent(), 'nothing is changed: no profile update / MFA / IP / phone / e-mail request was sent').toEqual([]);
      // read the profile again: the personal information is the same
      await app.click('#dropdownMenuButton', { note: 'Profile button' });
      await app.click('#txtUsrProfile', { note: 'User Profile (card Edit)' });
      await expect(page, 'route /user-profile').toHaveURL(/user-profile/i, { timeout: 60000 });
      await app.waitText('User Profile');
      await showSection(app, /Personal Information/i);
      expect(await personal(app), 'nothing is changed: Personal Information is the same').toEqual(before);
    });
  } finally {
    await page.unroute(WRITE).catch(() => undefined);
    await app.cleanup(async () => { await up.home(app); });
  }
});
