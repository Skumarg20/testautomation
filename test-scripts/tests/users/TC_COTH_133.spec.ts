// TC_COTH_133: Change password with New and Confirm different is refused   (P2, negative, auth)
// Source: test-cases/trades/common_other_e2e.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screen (code KB): Profile button #dropdownMenuButton > card 'Edit' #txtUsrProfile (live, TC_AUTH_030) -> User Profile
// (/support/user-profile, UserProfileComponent) > 'Change Password' -> popup AddUserComponent 'Changes Password' with
// form controls oldPassword / newPassword / confirmpassword; the mismatch is caught in the browser
// (validateConfirmPassword: 'Confirm password does not match with password !'); the change is posted to
// LoginUser/ValidLoginNew (UpdateUserMatser).
// QUESTION: the sheet's 'User Profile' entry of the Profile menu is taken as the card's Edit button (#txtUsrProfile);
// the URL /user-profile is asserted. TODO live: the popup's 'Change Password' button and form-control selectors.
// SAFETY: the shared QA login's password must never change. Every password-change request (ValidLoginNew,
// ChangePassword, UpdateUserPassword, a profile update carrying a password) is aborted by a route guard while the
// popup is open, and the test asserts none was even attempted. The current password is typed from the run settings
// and never logged.
// RISK: step 8 logs the shared QA session out and signs in again with the old password (app.relogin), then reopens
// the company. Anyone using the same login in another browser is not affected by the guard, only by the re-login.
// Test data: none (New Qa@12345 / Confirm Qa@12346 are typed, never saved). Company: the open QA company
// (QA GST Billing General). Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as up from '../../lib/userPowerSteps';
import { watchToasts } from '../../lib/outstandingSteps';
import { settings } from '../../lib/config';

const MODAL = 'ngb-modal-window:visible';
const ANY = '**/*';
const CHANGE = /ValidLoginNew|ChangePassword|UpdateUserPassword|ReadUpdateUserProfileData/i;

/** Abort every request that could change the password; returns the URLs that were attempted. */
async function blockPasswordChange(app: App): Promise<() => string[]> {
  const hits: string[] = [];
  await app.page.route(CHANGE, async (route) => {
    const r = route.request();
    const t = r.resourceType();
    const body = r.postData() || '';
    const isRead = /ReadUpdateUserProfileData/i.test(r.url()) && !/password/i.test(body);
    if ((t !== 'xhr' && t !== 'fetch') || r.method() === 'GET' || isRead) { await route.continue(); return; }
    hits.push(`${r.method()} ${r.url()}`);
    await route.abort();
  });
  // Second net (added 16-Dec by review): ANY non-GET xhr/fetch whose body carries the test's new passwords is
  // aborted too, whatever its URL, in case the real change endpoint has a name not in CHANGE.
  await app.page.route(ANY, async (route) => {
    const r = route.request();
    const t = r.resourceType();
    const body = r.postData() || '';
    if ((t === 'xhr' || t === 'fetch') && r.method() !== 'GET' && /Qa@1234[56]/.test(body)) {
      hits.push(`${r.method()} ${r.url()}`);
      await route.abort();
      return;
    }
    await route.fallback();
  });
  return () => hits;
}

/** A field of the open Changes Password popup by its form control name. TODO live: ids. */
const pwBox = (app: App, name: string) => app.page.locator(`${MODAL} :is([formcontrolname="${name}"], #${name})`).first();

test('Change password with New and Confirm different is refused',
  { tag: ['@TC_COTH_133', '@p2', '@users', '@auth'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_133', createsData: false });
  const page = app.page;
  let sent: () => string[] = () => [];
  let toasts: () => Promise<string> = async () => '';
  try {
    await test.step('1. Click Profile menu > User Profile', async () => {
      expect(settings.PASSWORD, 'precondition: the test login password is known to the run').not.toBe('');
      await app.useCompany(up.COMPANY);
      sent = await blockPasswordChange(app);
      await app.click('#dropdownMenuButton', { note: 'Profile button' });
      await app.click('#txtUsrProfile', { note: 'User Profile (card Edit)' });
      await expect(page, 'User Profile opens').toHaveURL(/user-profile/i, { timeout: 60000 });
      await app.waitText('Change Password');
    });

    await test.step("2. Click 'Change Password'", async () => {
      await app.click('xpath=(//*[self::button or self::a][contains(normalize-space(),"Change Password")][not(ancestor::ngb-modal-window)])[1]', { note: 'Change Password' });
      await app.sleep(2);
      await expect(pwBox(app, 'oldPassword'), 'the change password popup opens').toBeVisible();
    });

    await test.step('3. Current Password: the correct password', async () => {
      await pwBox(app, 'oldPassword').fill(settings.PASSWORD);   // not via app.fill: the password is never logged
      await app.note('Current Password typed (hidden)');
    });

    await test.step('4. New Password: Qa@12345', async () => {
      await pwBox(app, 'newPassword').pressSequentially('Qa@12345', { delay: 20 });
    });

    await test.step('5. Confirm New Password: Qa@12346', async () => {
      await pwBox(app, 'confirmpassword').pressSequentially('Qa@12346', { delay: 20 });
    });

    await test.step("6. Click 'Change Password'", async () => {
      toasts = watchToasts(app);
      // TODO live: the popup's submit button text
      await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Change Password") or contains(normalize-space(),"Save") or contains(normalize-space(),"Update")])[last()]',
        { insideModal: true, note: "Change Password (requests aborted by the guard)" });
      await app.sleep(3);
    });

    await test.step('7. Read the message near Confirm New Password / in the alert', async () => {
      await app.screenshot('TC_COTH_133');
      const said = `${await toasts()} | ${await up.messages(app)}`;
      await app.note(`message: ${said}`);
      expect(said, 'a mismatch message (passwords do not match) is shown').toMatch(/does not match|do not match|not match/i);
      await expect(pwBox(app, 'confirmpassword'), 'Confirm New Password is flagged').toHaveClass(/ng-invalid/);
      expect(said, 'no success message').not.toMatch(/success/i);
      expect(sent(), 'password is not changed: no change request was even attempted').toEqual([]);
      await app.press('Escape', { note: 'Esc (close the popup)' });
      await app.sleep(1.5);
      if (await page.locator(`${MODAL} #btnNo`).count()) await app.click(`${MODAL} #btnNo`, { insideModal: true, note: 'Do not save' });
      expect(sent(), 'still no change request').toEqual([]);
    });

    await test.step('8. Log out and log in with the old password', async () => {
      await page.unroute(CHANGE).catch(() => undefined);   // sign-in itself must not be blocked
      await page.unroute(ANY).catch(() => undefined);
      await app.relogin({ note: 'Log out; sign in with the old password' });
      await app.waitText('Books From', { timeoutMs: 120000 });
      await expect(page, 'old password still works: signed in (not on the login page)').not.toHaveURL(/login/i);
    });
  } finally {
    await page.unroute(CHANGE).catch(() => undefined);
    await page.unroute(ANY).catch(() => undefined);
    await app.cleanup(async () => { await up.home(app); });
  }
});
