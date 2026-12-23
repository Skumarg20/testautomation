// TC_CMAS_223: Invite user without Name is refused; Name is limited to 40 characters   (P3, negative / boundary)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Form (code KB, backend/knowledge/masters_admin.yaml 'Invite User / Update User', modal AddNewUser): Email ID #emailid,
// Mobile No. #mobileno, User Id #username (max 50) / User Name #name (max 40, requiredWithMinLength('User Name')),
// Role select#operatortype; save -> POST User/SaveUser.
// QUESTION: the sheet's 'User Name' field is taken as the 40-character box #name (KB: username max 50, name max 40);
// TODO live: confirm the box id.
// SAFETY: nothing is invited (sheet precondition). Every invite / mail / SMS / WhatsApp / OTP request (User/SaveUser
// included) is aborted by a route guard and the test asserts that none was even attempted. Closed with Esc.
// Test data: test values only, never saved (Email qa.tc223.check@example.com, Mobile 9000000223).
// Precondition: a free user seat. On the QA tenant the plan limit ('Allowed 2 users only', TC_USER_010) blocks the form;
// then step 1 fails (the form does not open) - QUESTION: needs a free seat on the QA tenant to reach the form.
// Company: QA Billing General (sheet). Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as up from '../../lib/userPowerSteps';
import { watchToasts } from '../../lib/outstandingSteps';

const MODAL = 'ngb-modal-window:visible';
const NAME = `${MODAL} #name`;
const SEND = /SaveUser|InviteUser|SendMail|SendEmail|EmailSend|SendSms|SmsSend|whatsapp|SendOtp|GenerateOtp/i;
const LONG = 'QAUSERNAMEQAUSERNAMEQAUSERNAMEQAUSERNAMEQAUSE';

/** Abort every invite / message request from now on; returns the URLs that were attempted. */
async function blockSends(app: App): Promise<() => string[]> {
  const hits: string[] = [];
  await app.page.route(SEND, async (route) => {
    const t = route.request().resourceType();
    if (t !== 'xhr' && t !== 'fetch') { await route.continue(); return; }
    hits.push(`${route.request().method()} ${route.request().url()}`);
    await route.abort();
  });
  return () => hits;
}

test('Invite user without Name is refused; Name is limited to 40 characters',
  { tag: ['@TC_CMAS_223', '@p3', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_223', createsData: false });
  expect(LONG.length, 'the sheet value has 45 characters').toBe(45);
  let sent: () => string[] = () => [];
  let toasts: () => Promise<string> = async () => '';
  try {
    await test.step("1. Open Settings icon (dashboard) > 'Dashboard Setting' > User Access & Privileges > Configure > User List > Invite User", async () => {
      await app.useCompany(up.COMPANY_2);
      sent = await blockSends(app);
      await up.openUsers(app);
      await app.click('xpath=//button[contains(normalize-space(),"Invite User")][not(ancestor::ngb-modal-window)]', { note: 'Invite User' });
      await app.sleep(3);
      const limit = await app.page.getByText(/Allowed\s+\d+\s+users?\s+only/i).count();
      expect(limit, "precondition: a free user seat (no 'Allowed N users only' alert)").toBe(0);
      await expect(app.page.locator(`${MODAL} #emailid`).first(), 'the Invite User form opens').toBeVisible();
    });

    await test.step('2. Fill Email Id and a 10-digit Mobile No (test values)', async () => {
      await app.fill('ngb-modal-window #emailid', 'qa.tc223.check@example.com', { insideModal: true, note: 'Email Id (test value)' });
      await app.fill('ngb-modal-window #mobileno', '9000000223', { insideModal: true, note: 'Mobile No (test value)' });
    });

    await test.step("3. Leave User Name empty and click 'Save'", async () => {
      await expect(app.page.locator(NAME).first(), 'User Name is empty').toHaveValue('');
      toasts = watchToasts(app);
      await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Invite") or contains(normalize-space(),"Save")])[last()]',
        { insideModal: true, note: 'Save / Invite (requests aborted by the guard)' });
      await app.sleep(3);
    });

    await test.step('4. Read the message under the name field', async () => {
      await app.screenshot('TC_CMAS_223_empty');
      await expect(app.page.locator(NAME).first(), "the empty name is flagged (required)").toHaveClass(/ng-invalid/);
      const said = `${await toasts()} | ${await up.messages(app)}`;
      await app.note(`messages: ${said}`);
      expect(said, "the message names 'User Name' as required").toMatch(/User Name/i);
      expect(said, "no 'User Invited Successfully'").not.toMatch(/User Invited Successfully/i);
      expect(sent(), 'nothing is saved (no SaveUser / mail request attempted)').toEqual([]);
      await expect(app.page.locator(`${MODAL} #emailid`).first(), 'the form stays open').toBeVisible();
    });

    await test.step('5. In User Name type 45 characters (e.g. QAUSERNAMEQAUSERNAMEQAUSERNAMEQAUSERNAMEQAUSE)', async () => {
      const box = app.page.locator(NAME).first();
      await box.click();
      await box.pressSequentially(LONG, { delay: 20 });   // typed key by key, as a user would
      await app.sleep(1);
    });

    await test.step('6. Count the characters that stayed in the field', async () => {
      const kept = await app.page.locator(NAME).first().inputValue();
      await app.note(`User Name kept ${kept.length} characters: ${kept}`);
      expect(kept.length, 'the name field stops at 40 characters').toBe(40);
      expect(kept, 'the first 40 typed characters are kept').toBe(LONG.slice(0, 40));
    });

    await test.step('7. Close without inviting', async () => {
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(1.5);
      if (await app.page.locator(`${MODAL} #btnNo`).count()) await app.click(`${MODAL} #btnNo`, { insideModal: true, note: 'Do not save' });
      expect(await app.page.locator(`${MODAL} #emailid`).count(), 'the Invite window is closed').toBe(0);
      expect(sent(), 'nothing invited or sent').toEqual([]);
    });
  } finally {
    await app.page.unroute(SEND).catch(() => undefined);
    await app.cleanup(async () => { await up.home(app); });
  }
});
