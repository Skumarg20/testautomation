// TC_USER_010: "Invite User" when the plan's user limit is reached   (P2, boundary)
// Source: test-cases/library/users.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Live on the garments tenant (ai-projects UR-10, LIVE): dialog 'Alert!' with 'Allowed 2 users only', button OK.
// Precondition (sheet): the plan's user limit is already reached (2 users on the QA tenant) - the script does not add
// users; if a seat is free the Invite form opens and this test fails on the first expected.
// SAFETY: nobody is invited. Every invite / mail / SMS / WhatsApp / OTP request is aborted by a route guard and the
// test asserts that none was even attempted. Test data: none. Company: QA GST Billing General. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as up from '../../lib/userPowerSteps';

const MODAL = 'ngb-modal-window';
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

/** Users listed on the All Users tab (the grid pads itself with empty rows). */
async function userTotal(app: App): Promise<number> {
  return app.page.locator('xpath=//div[@role="row"][@row-index][not(ancestor::ngb-modal-window)][not(ancestor::*[contains(@class,"ag-header")])]')
    .evaluateAll((rs) => new Set(rs.filter((r) => ((r as HTMLElement).innerText || '').trim()).map((r) => r.getAttribute('row-index'))).size);
}

test('"Invite User" when the plan\'s user limit is reached',
  { tag: ['@TC_USER_010', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'TC_USER_010', createsData: false });
  let users = 0;
  let sent: () => string[] = () => [];
  try {
    await test.step('1. Log in and open the QA company (e.g. QA Billing General)', async () => {
      await app.useCompany(up.COMPANY);
      sent = await blockSends(app);
    });

    await test.step("2. Click the Settings icon (top right of the dashboard); in 'Dashboard setting' find 'User Access & Privileges' and click 'Configure' (screen 'User List', URL /mstr/usermaster)", async () => {
      await up.openUsers(app);
    });

    await test.step("3. Stay on the 'All Users' tab and count the users listed", async () => {
      users = await userTotal(app);
      await app.note(`users listed: ${users}`);
      expect(users, 'users are listed').toBeGreaterThan(0);
    });

    await test.step("4-5. Click 'Invite User'; read the alert", async () => {
      await app.click('xpath=//button[contains(normalize-space(),"Invite User")][not(ancestor::ngb-modal-window)]', { note: 'Invite User' });
      await app.waitText('Allowed');
      const said = await up.messages(app);
      await app.screenshot('TC_USER_010');
      expect(said, "dialog 'Alert!'").toMatch(/Alert!/);
      const m = /Allowed\s+(\d+)\s+users?\s+only/i.exec(said);
      expect(m, "text 'Allowed N users only'").toBeTruthy();
      const n = Number(m![1]);
      expect(n, 'N = number of users of the plan = the users listed (limit reached)').toBe(users);
      expect(n, 'N = 2 on the QA tenant (sheet)').toBe(2);
    });

    await test.step("6. Click 'OK'", async () => {
      await app.click('xpath=(//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="ok"])[last()]', { note: 'OK' });
      await app.sleep(2);
      expect(await app.page.locator(`${MODAL}:visible #emailid, ${MODAL}:visible #operatortype`).count(), 'the Invite User form does NOT open').toBe(0);
      expect(sent(), 'no invite e-mail / SMS request is sent').toEqual([]);
      await up.openUsers(app);
      expect(await userTotal(app), 'user count stays the same').toBe(users);
    });
  } finally {
    await app.page.unroute(SEND).catch(() => undefined);
    await app.cleanup(async () => { await up.home(app); });
  }
});
