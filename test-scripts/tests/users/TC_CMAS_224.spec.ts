// TC_CMAS_224: Edit user keeps e-mail, mobile and user name read-only   (P3, UI)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Form (code KB, backend/knowledge/masters_admin.yaml 'Invite User / Update User', modal AddNewUser): on Update the
// Email ID #emailid, Mobile No. #mobileno and User Id #username are disabled; Role select#operatortype and the company
// mapping (seletedCompanyData) stay editable; save -> POST User/SaveUser (ActionType E).
// Test data: the tenant's second (invited) user, already listed (TC_USER_010: 2 users on the QA tenant). The shared QA
// login's own row and the Super Admin row are never opened. The script cannot invite a user (that sends an e-mail):
// with no second user listed the test fails on step 1.
// SAFETY: nothing is changed. Every SaveUser / mail / SMS / WhatsApp / OTP request is aborted by a route guard and the
// test asserts that none was attempted; the window is left with Esc (a 'Save Changes' question is answered No).
// TODO live: the Edit icon of a user row (assumed the same grid buttons as the Roles tab, Grideditbtn*, row selected
// first because the icons act on the selected row - D-UR-1) and the company box id.
// Company: QA Billing General (sheet). Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as up from '../../lib/userPowerSteps';
import { settings } from '../../lib/config';

const MODAL = 'ngb-modal-window:visible';
const SEND = /SaveUser|InviteUser|SendMail|SendEmail|EmailSend|SendSms|SmsSend|whatsapp|SendOtp|GenerateOtp/i;
const USER_ROWS = 'xpath=//div[@role="row"][@row-index][not(ancestor::ngb-modal-window)][not(ancestor::*[contains(@class,"ag-header")])]';
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const LOCKED: [string, string][] = [['Email Id', '#emailid'], ['Mobile No', '#mobileno'], ['User Name', '#username']];

/** Abort every save / message request from now on; returns the URLs that were attempted. */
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
  return app.page.locator(USER_ROWS).evaluateAll((rs) => {
    const m: Record<string, string> = {};
    rs.forEach((r) => {
      const i = r.getAttribute('row-index') || '';
      m[i] = `${m[i] || ''} ${((r as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()}`.trim();
    });
    return Object.values(m).filter(Boolean);
  });
}

test('Edit user keeps e-mail, mobile and user name read-only',
  { tag: ['@TC_CMAS_224', '@p3', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_224', createsData: false });
  let sent: () => string[] = () => [];
  let email = '';
  let rowBefore = '';
  const before: Record<string, string> = {};
  try {
    await test.step("1. Open Settings icon (dashboard) > 'Dashboard Setting' > User Access & Privileges > Configure > User List", async () => {
      await app.useCompany(up.COMPANY_2);
      sent = await blockSends(app);
      await up.openUsers(app);
      const me = settings.USER.toLowerCase();
      const other = (await userRows(app)).find((t) => EMAIL.test(t) && !(me && t.toLowerCase().includes(me)) && !/Super Admin/i.test(t));
      expect(other, 'precondition: the organisation has a second (invited) user - not the QA login, not Super Admin').toBeTruthy();
      rowBefore = other!;
      email = EMAIL.exec(other!)![0];
      await app.note(`second user: ${rowBefore}`);
    });

    await test.step('2. Click Edit on the second user', async () => {
      const row = `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[normalize-space()=${up.xq(email)}]]`;
      await app.click(`xpath=(${row}//div[@col-id])[1]`, { note: `Select the user ${email}` });
      await app.sleep(1);
      // TODO live: the Edit icon of a user row
      await app.click(`xpath=(${row}//button[starts-with(@id,"Grideditbtn") or contains(@title,"Edit")])[1]`, { note: `Edit user ${email}` });
      await app.sleep(3);
      await expect(app.page.locator(`${MODAL} #emailid`).first(), 'the user form opens').toBeVisible();
      await expect(app.page.locator(`${MODAL} #emailid`).first(), 'it is the second user').toHaveValue(email);
      for (const [, id] of LOCKED) before[id] = await app.page.locator(`${MODAL} ${id}`).first().inputValue();
    });

    await test.step('3. Try to click into Email Id, Mobile No and User Name and type', async () => {
      for (const [label, id] of LOCKED) {
        const box = app.page.locator(`${MODAL} ${id}`).first();
        await expect(box, `${label} is disabled`).toBeDisabled();
        // nothing else keeps the focus, so the typed key can only land in this box
        await app.page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
        await box.click({ force: true }).catch(() => undefined);   // a user's click on the greyed box
        await app.page.keyboard.type('X');
        await expect(box, `${label} cannot be typed into`).toHaveValue(before[id]);
      }
    });

    await test.step('4. Look at the Role and Company fields', async () => {
      await expect(app.page.locator(`${MODAL} #operatortype`).first(), 'Role can still be edited').toBeEnabled();
      // TODO live: the company picker id (KB form control seletedCompanyData)
      const company = app.page.locator(`${MODAL} :is(#seletedCompanyData, [formcontrolname="seletedCompanyData"])`).first();
      await expect(company, 'the Company field is shown').toBeVisible();
      await expect(company, 'Company can still be edited').toBeEnabled();
      await app.screenshot('TC_CMAS_224');
    });

    await test.step('5. Press Esc without saving', async () => {
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(1.5);
      if (await app.page.locator(`${MODAL} #btnNo`).count()) await app.click(`${MODAL} #btnNo`, { insideModal: true, note: 'Do not save' });
      expect(await app.page.locator(`${MODAL} #emailid`).count(), 'the user window is closed').toBe(0);
      expect(sent(), 'nothing is saved (no SaveUser request attempted)').toEqual([]);
      await up.openUsers(app);
      const after = (await userRows(app)).find((t) => t.toLowerCase().includes(email.toLowerCase()));
      expect(after, 'nothing changes after Esc: the user row is the same').toBe(rowBefore);
    });
  } finally {
    await app.page.unroute(SEND).catch(() => undefined);
    await app.cleanup(async () => { await up.home(app); });
  }
});
