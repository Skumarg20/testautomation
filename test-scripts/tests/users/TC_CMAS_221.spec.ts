// TC_CMAS_221: Invite user form refuses a bad e-mail and a 9-digit mobile   (P2, negative)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Form (code KB, backend/knowledge/masters_admin.yaml 'Invite User / Update User', modal AddNewUser): Email ID #emailid
// (pattern REGEX.emaildoubledot), Mobile No. #mobileno (India: exactly 10 digits), User Id / User Name #username / #name,
// Role select#operatortype; save -> POST User/SaveUser.
// SAFETY: nothing is invited. Every invite / mail / SMS / WhatsApp / OTP request (User/SaveUser included) is aborted by a
// route guard, and the test asserts that none was even attempted (the form must refuse before sending). The window is
// closed with Esc. Role picked = the predefined 'Operator' (only chosen in the form, never saved).
// Precondition: a free user seat. On the QA tenant the plan limit ('Allowed 2 users only', TC_USER_010) blocks the form;
// then step 2 fails (the form does not open) - QUESTION: needs a free seat on the QA tenant to reach the form.
// QUESTION: the exact validation texts are unverified; the fields are asserted flagged (Angular ng-invalid).
// Test data: none. Company: QA GST Billing General. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as up from '../../lib/userPowerSteps';
import { watchToasts } from '../../lib/outstandingSteps';

const MODAL = 'ngb-modal-window:visible';
const SEND = /SaveUser|InviteUser|SendMail|SendEmail|EmailSend|SendSms|SmsSend|whatsapp|SendOtp|GenerateOtp/i;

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

test('Invite user form refuses a bad e-mail and a 9-digit mobile',
  { tag: ['@TC_CMAS_221', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_221', createsData: false });
  let sent: () => string[] = () => [];
  let toasts: () => Promise<string> = async () => '';
  try {
    await test.step("1. Open Settings icon (dashboard) > 'Dashboard Setting' > User Access & Privileges > Configure; the 'User List' window opens", async () => {
      await app.useCompany(up.COMPANY);
      sent = await blockSends(app);
      await up.openUsers(app);
    });

    await test.step("2. Click 'Invite User'", async () => {
      await app.click('xpath=//button[contains(normalize-space(),"Invite User")][not(ancestor::ngb-modal-window)]', { note: 'Invite User' });
      await app.sleep(3);
      const limit = await app.page.getByText(/Allowed\s+\d+\s+users?\s+only/i).count();
      expect(limit, "precondition: a free user seat (no 'Allowed N users only' alert)").toBe(0);
      await expect(app.page.locator(`${MODAL} #emailid`).first(), 'the Invite User form opens').toBeVisible();
    });

    await test.step('3. Email Id = qa..x@test', async () => {
      await app.fill('ngb-modal-window #emailid', 'qa..x@test', { insideModal: true, note: 'Email Id' });
    });

    await test.step('4. Mobile No = 987654321 (9 digits)', async () => {
      await app.fill('ngb-modal-window #mobileno', '987654321', { insideModal: true, note: 'Mobile No' });
    });

    await test.step('5. User Name = QA Invite Check; pick a Role', async () => {
      // TODO live: the user-name box id (KB: username / name)
      await app.fill('ngb-modal-window :is(#username, #name)', 'QA Invite Check', { insideModal: true, note: 'User Name' });
      await app.select('ngb-modal-window #operatortype', 'Operator', { insideModal: true, note: 'Role = Operator' });
    });

    await test.step("6. Click 'Save' / Invite", async () => {
      toasts = watchToasts(app);
      await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Invite") or contains(normalize-space(),"Save")])[last()]',
        { insideModal: true, note: 'Save / Invite (requests aborted by the guard)' });
      await app.sleep(3);
    });

    await test.step('7. Read the messages under Email Id and Mobile No', async () => {
      await app.screenshot('TC_CMAS_221');
      await expect(app.page.locator(`${MODAL} #emailid`).first(), 'Email Id is flagged invalid (double dot not allowed)').toHaveClass(/ng-invalid/);
      await expect(app.page.locator(`${MODAL} #mobileno`).first(), 'Mobile No is flagged: 10 digits needed for India').toHaveClass(/ng-invalid/);
      expect(await toasts(), "no 'User Invited Successfully' message").not.toMatch(/User Invited Successfully/i);
      expect(sent(), 'no invitation request / e-mail sent').toEqual([]);
    });

    await test.step('8. Close the window without inviting (Esc)', async () => {
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(1.5);
      if (await app.page.locator(`${MODAL} #btnNo`).count()) await app.click(`${MODAL} #btnNo`, { insideModal: true, note: 'Do not save' });
      expect(await app.page.locator(`${MODAL} #emailid`).count(), 'the Invite window is closed').toBe(0);
      expect(await toasts(), "still no 'User Invited Successfully'").not.toMatch(/User Invited Successfully/i);
      expect(sent(), 'still nothing sent').toEqual([]);
    });
  } finally {
    await app.page.unroute(SEND).catch(() => undefined);
    await app.cleanup(async () => { await up.home(app); });
  }
});
