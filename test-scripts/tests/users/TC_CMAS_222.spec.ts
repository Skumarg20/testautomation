// TC_CMAS_222: Invite user with an e-mail already in the organisation is flagged   (P2, negative)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Form (code KB, backend/knowledge/masters_admin.yaml 'Invite User / Update User', modal AddNewUser): Email ID #emailid,
// Mobile No. #mobileno, User Id / User Name #username / #name, Role select#operatortype; save -> POST User/SaveUser.
// The duplicate e-mail check is done in the browser against the User List grid (KB: 'duplicate in the grid ->
// <field> already a part of this organisation.'); the mobile number is not checked for duplicates.
// SAFETY: nothing is invited. KB rule: the SERVER turns an invite of an existing e-mail into an UPDATE of that user,
// so every invite / mail / SMS / WhatsApp / OTP request (User/SaveUser included) is aborted by a route guard and the
// test asserts that none was even attempted. The window is closed with Esc. Role picked = the predefined 'Operator'
// (only chosen in the form, never saved).
// Test data: the e-mail of a user already listed on the User List that is NOT the shared QA login (the tenant's second
// user, TC_USER_010: 2 users); Mobile No = a 10-digit test number, User Name 'QA Dup Check' (never saved).
// Precondition: a free user seat. On the QA tenant the plan limit ('Allowed 2 users only', TC_USER_010) blocks the form;
// then step 2 fails (the form does not open) - QUESTION: needs a free seat on the QA tenant to reach the form.
// QUESTION: the sheet says the message starts with the e-mail ('<e-mail> already a part of this organisation.'), the KB
// says it starts with the field name ('Email ID already a part ...'); the sheet's text is asserted.
// Company: QA Billing General (sheet). Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as up from '../../lib/userPowerSteps';
import { watchToasts } from '../../lib/outstandingSteps';
import { settings } from '../../lib/config';

const MODAL = 'ngb-modal-window:visible';
const SEND = /SaveUser|InviteUser|SendMail|SendEmail|EmailSend|SendSms|SmsSend|whatsapp|SendOtp|GenerateOtp/i;
const USER_ROWS = 'xpath=//div[@role="row"][@row-index][not(ancestor::ngb-modal-window)][not(ancestor::*[contains(@class,"ag-header")])]';
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;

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

/** Text of every listed user row of the User List (the grid pads itself with empty rows). */
async function userRows(app: App): Promise<string[]> {
  const by = await app.page.locator(USER_ROWS).evaluateAll((rs) => {
    const m: Record<string, string> = {};
    rs.forEach((r) => {
      const i = r.getAttribute('row-index') || '';
      m[i] = `${m[i] || ''} ${((r as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()}`.trim();
    });
    return Object.values(m).filter(Boolean);
  });
  return by;
}

test('Invite user with an e-mail already in the organisation is flagged',
  { tag: ['@TC_CMAS_222', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_222', createsData: false });
  let sent: () => string[] = () => [];
  let toasts: () => Promise<string> = async () => '';
  let email = '';
  let rowsWithEmail = 0;
  try {
    await test.step("1. Open Settings icon (dashboard) > 'Dashboard Setting' > User Access & Privileges > Configure > User List", async () => {
      await app.useCompany(up.COMPANY_2);
      sent = await blockSends(app);
      await up.openUsers(app);
      // precondition: another user is already in the organisation (note its e-mail) - not the shared QA login itself
      const me = settings.USER.toLowerCase();
      const other = (await userRows(app)).find((t) => EMAIL.test(t) && !(me && t.toLowerCase().includes(me)) && !/Super Admin/i.test(t));
      expect(other, 'precondition: a second user (not the QA login, not Super Admin) is listed with an e-mail').toBeTruthy();
      email = EMAIL.exec(other!)![0];
      rowsWithEmail = (await userRows(app)).filter((t) => t.toLowerCase().includes(email.toLowerCase())).length;
      await app.note(`existing user e-mail: ${email} (rows: ${rowsWithEmail})`);
      expect(rowsWithEmail, 'the existing e-mail is listed once').toBe(1);
    });

    await test.step("2. Click 'Invite User'", async () => {
      await app.click('xpath=//button[contains(normalize-space(),"Invite User")][not(ancestor::ngb-modal-window)]', { note: 'Invite User' });
      await app.sleep(3);
      const limit = await app.page.getByText(/Allowed\s+\d+\s+users?\s+only/i).count();
      expect(limit, "precondition: a free user seat (no 'Allowed N users only' alert)").toBe(0);
      await expect(app.page.locator(`${MODAL} #emailid`).first(), 'the Invite User form opens').toBeVisible();
    });

    await test.step('3. Email Id = the e-mail of the existing user', async () => {
      await app.fill('ngb-modal-window #emailid', email, { insideModal: true, note: 'Email Id = existing user e-mail' });
    });

    await test.step('4. Mobile No = a new 10-digit test number; User Name = QA Dup Check; pick a Role', async () => {
      await app.fill('ngb-modal-window #mobileno', '9000000222', { insideModal: true, note: 'Mobile No (test number)' });
      // TODO live: the user-name box id (KB: username / name)
      await app.fill('ngb-modal-window :is(#username, #name)', 'QA Dup Check', { insideModal: true, note: 'User Name' });
      await app.select('ngb-modal-window #operatortype', 'Operator', { insideModal: true, note: 'Role = Operator' });
    });

    await test.step("5. Click 'Save' / Invite", async () => {
      toasts = watchToasts(app);
      await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Invite") or contains(normalize-space(),"Save")])[last()]',
        { insideModal: true, note: 'Save / Invite (requests aborted by the guard)' });
      await app.sleep(3);
    });

    await test.step('6. Read the message', async () => {
      await app.screenshot('TC_CMAS_222');
      const said = `${await toasts()} | ${await up.messages(app)}`;
      await app.note(`message: ${said}`);
      const esc = email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      expect(said, "message '<e-mail> already a part of this organisation.'").toMatch(new RegExp(`${esc}\\s+already a part of this organisation\\.`, 'i'));
      expect(said, "no 'User Invited Successfully'").not.toMatch(/User Invited Successfully/i);
      expect(sent(), 'no invite is sent (no SaveUser / mail request attempted)').toEqual([]);
      // (The mobile number is not checked for duplicates): the message names the e-mail, not the mobile
      expect(said, 'the mobile number is not flagged as a duplicate').not.toMatch(/9000000222\s+already a part/i);
    });

    await test.step('7. Close the window', async () => {
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(1.5);
      if (await app.page.locator(`${MODAL} #btnNo`).count()) await app.click(`${MODAL} #btnNo`, { insideModal: true, note: 'Do not save' });
      expect(await app.page.locator(`${MODAL} #emailid`).count(), 'the Invite window is closed').toBe(0);
      expect(sent(), 'still nothing sent').toEqual([]);
      await up.openUsers(app);
      const after = (await userRows(app)).filter((t) => t.toLowerCase().includes(email.toLowerCase())).length;
      expect(after, 'the User List has no duplicate row for that e-mail').toBe(rowsWithEmail);
      expect((await userRows(app)).some((t) => /QA Dup Check/i.test(t)), "no 'QA Dup Check' user listed").toBe(false);
    });
  } finally {
    await app.page.unroute(SEND).catch(() => undefined);
    await app.cleanup(async () => { await up.home(app); });
  }
});
