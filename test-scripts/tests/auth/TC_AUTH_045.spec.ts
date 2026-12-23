// TC_AUTH_045: Session timeout / screen lock follows the Control Room auto-logout setting   (P2; ai-projects AU-17;
// Jira MBC-17440 / MBC-17441 / MBC-1844; support MB-38250)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Setting: Control Room 4004 "Auto Software logout" (Company Setting group), set with app.setSetting (Settings >
// Dashboard Settings > Control Room > Configure, search, Esc > Save > Ok, read back: lib/controlRoom.setSetting). The
// value found at the start is put back at step 13 and, pass or fail, by the fixture teardown (lib/fixtures, undoJournal).
// Lock screen (newmarg-webangular20 app.component.ts:203-230, Shared/lock.component.ts): cookie isLockScreen = 1,
// fields Pin1-Pin4 / password, buttons Unlock and Logout. Unlock uses the login's password exactly as lib/auth.login
// reads it (settings.PIN || settings.PASSWORD from lib/config); nothing secret is written here.
// Company: QA Billing General (the sheet's example). Long test: 5 min + 30 min idle (timeout 60 min).
// RISK: while the setting is "After 5 Mins" every session of the shared QA login in QA Billing General (e.g. the
// Studio) can lock after 5 idle minutes; run it when nobody works in that company.
// NOT exercised on purpose (safety of the shared login): a WRONG unlock password (a failed sign-in on the shared
// login) and the Lock Screen "Logout" button (it would log the shared session out). QUESTION: decide whether those two
// expected results get a disposable user; until then they are not asserted here.
// QUESTION: only "After 5 Mins" and "Never" are confirmed option names of setting 4004 (docs/Jira); the default is
// stored as "00 Min". The option texts are used as the sheet writes them.
// Test data: none. Not destructive (one Control Room setting, put back).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Page } from '@playwright/test';
import { settings } from '../../lib/config';
import * as cr from '../../lib/controlRoom';
import * as qa from '../../lib/qaCompany';

const COMPANY = 'QA Billing General';
const SETTING = 'Auto Software logout';
const MIN = 60_000;

async function lockCookie(page: Page): Promise<string> {
  const c = (await page.context().cookies()).find((k) => k.name === 'isLockScreen');
  return c ? c.value : '';
}
const unlockBtn = (page: Page) => page.getByRole('button', { name: /unlock/i });

/** The Lock Screen is up: cookie isLockScreen = 1 and its Unlock button is shown. */
async function locked(page: Page): Promise<boolean> {
  return (await lockCookie(page)) === '1' && (await unlockBtn(page).first().isVisible().catch(() => false));
}

test('Session timeout / screen lock follows the Control Room auto-logout setting → "After 5 Mins": Lock Screen after ~5 idle min, unlock returns to the same page → "Never": no lock after 30+ idle min → setting put back',
  { tag: ['@TC_AUTH_045', '@p2', '@auth', '@control-room'] }, async ({ app }) => {
  test.setTimeout(60 * MIN);
  app.meta({ id: 'TC_AUTH_045', createsData: false });
  const page = app.page;
  const start = await qa.current(page);
  let orig = '';
  let lockedUrl = '';

  try {
    await test.step('1. Log in and open the QA company; wait for the Dashboard', async () => {
      await app.useCompany(COMPANY);
      await app.press('Alt+h', { note: 'Dashboard' });
      await app.waitText('Books From');
      orig = (await cr.readSetting(page, SETTING)).value;
      await app.note(`${SETTING} at the start: "${orig}"`);
      expect(orig, `the current value of "${SETTING}" is read`).not.toBe('');
    });

    await test.step('2-6. Settings (gear) > Dashboard Settings > Control Room > Configure; search "Logout"; "Auto Software logout" = "After 5 Mins"; Esc > Save > Ok', async () => {
      await app.setSetting(`${SETTING} = After 5 Mins`);
      // the Control Room value is saved and shows the selected option when the window is opened again
      await app.assertSetting(`${SETTING} = After 5 Mins`);
      await app.press('Alt+h', { note: 'Dashboard' });
      await app.waitText('Books From');
    });

    await test.step('7. Stay on the Dashboard and do not touch mouse or keyboard for 5 minutes', async () => {
      lockedUrl = page.url();
      await page.waitForTimeout(4 * MIN);
      // the lock does not come earlier than the chosen time
      expect(await locked(page), 'no Lock Screen before 5 idle minutes (checked at 4 min)').toBe(false);
      await page.waitForTimeout(1 * MIN);
    });

    await test.step('8. Look at the screen after 5 minutes: note whether the Lock Screen (PIN boxes / password with Unlock and Logout) appears', async () => {
      await expect.poll(() => locked(page), { message: 'after about 5 idle minutes the Lock Screen is shown (cookie isLockScreen = 1)', timeout: 2 * MIN, intervals: [5000] }).toBe(true);
      await expect(page.getByRole('button', { name: /logout/i }).or(page.getByText(/^\s*Logout\s*$/)).first(), 'the Lock Screen has a Logout button').toBeVisible();
      await expect(page.locator('input[type="password"]:visible, input[id^="Pin"]:visible').first(), 'the Lock Screen asks for the password / PIN').toBeVisible();
      await app.screenshot('TC_AUTH_045_locked');
    });

    await test.step('9. Unlock with your password (or the 4-digit PIN) and check you are back on the same page', async () => {
      const secret = settings.PIN || settings.PASSWORD;   // as lib/auth.login reads it; never logged
      expect(secret, 'the login password / PIN is configured').toBeTruthy();
      await page.locator('input[type="password"]:visible').first().fill(secret);
      await unlockBtn(page).first().click();
      await expect(unlockBtn(page), 'the Lock Screen is gone after the unlock').toHaveCount(0, { timeout: 30000 });
      expect(await lockCookie(page), 'cookie isLockScreen is no longer 1').not.toBe('1');
      expect(page.url(), 'back on the same page without a fresh login').toBe(lockedUrl);
      await expect(page.getByText('Books From').first(), 'the app is usable again').toBeVisible();
    });

    await test.step('10. Open Control Room again, search "Logout", set "Auto Software logout" to "Never", Esc > Save > Ok', async () => {
      await app.setSetting(`${SETTING} = Never`);
      await app.assertSetting(`${SETTING} = Never`);
      await app.press('Alt+h', { note: 'Dashboard' });
      await app.waitText('Books From');
    });

    await test.step('11. Stay idle for at least 30 minutes on the Dashboard', async () => {
      lockedUrl = page.url();
      await page.waitForTimeout(31 * MIN);
    });

    await test.step('12. Look at the screen after 30 minutes: note whether any lock screen or logout happened', async () => {
      expect(await lockCookie(page), 'with "Never": cookie isLockScreen is not 1').not.toBe('1');
      await expect(unlockBtn(page), 'with "Never": no Lock Screen after 30+ idle minutes').toHaveCount(0);
      expect(page.url(), 'with "Never": no automatic logout (still on the same page)').toBe(lockedUrl);
      await expect(page.getByText('Books From').first(), 'still signed in').toBeVisible();
    });
  } finally {
    await test.step('13. Restore "Auto Software logout" to the value you noted at the start (Esc > Save > Ok)', async () => {
      await app.cleanup(async () => {
        if (orig && (await qa.current(page)) === COMPANY) {
          await app.setSetting(`${SETTING} = ${orig}`);
          await app.assertSetting(`${SETTING} = ${orig}`);
        }
        if (start && (await qa.current(page)) !== start) await qa.switchCompany(page, start);
      });
    });
  }
});
