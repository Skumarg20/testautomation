// TC_USER_015: A role created in one company is offered in another company   (P2; NEEDS DECISION)
// Source: test-cases/library/users.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// The sheet asks to record whether the role is listed in the second company and to match 'the decided rule'.
// The rule used: roles and User Power are per login (tenant), not per company (code: RoleSave/GetuserRole, the SAFETY note
// of lib/userPowerSteps.ts and FE_UP_015). So the role must be listed in QA Grocery with the same Net Sale Full right
// and be offered in Invite User > Role there.
// QUESTION: is 'per login' the decided business rule? If roles must be per company, step 5 must assert 'not listed'.
// QUESTION: Invite User is blocked on the QA tenant by the plan limit ('Allowed 2 users only', TC_USER_010); then the
// Role-list check of step 5 fails here (a free seat is needed). Editing a real user to read its Role list is not done
// (existing users are never opened for edit). Nobody is invited: the Invite window is only read and closed, and every
// invite / mail / SMS request is aborted (asserted: none attempted).
// Test data the script makes itself: role QA_UP_USER_015_<run> (the sheet's QA-Role-<date>-<n>, QA_UP_ for the helpers).
// Companies: QA Billing General, then QA Grocery (both QA test companies of the login).
// Destructive: creates and deletes its own role.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as up from '../../lib/userPowerSteps';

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

test('A role created in one company is offered in another company',
  { tag: ['@TC_USER_015', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'TC_USER_015', createsData: true });
  const role = up.roleName('USER_015');
  let sent: () => string[] = () => [];
  try {
    await test.step('1. Open QA Billing General; Settings > User Access & Privileges > Configure > Roles', async () => {
      await app.useCompany('QA Billing General');
      sent = await blockSends(app);
      await up.openRoles(app);
    });

    await test.step('2. Create role QA-Role-<date>-<n> (Dashboard > Net Sale Full) and save', async () => {
      await up.createRole(app, role, 'QA TC_USER_015', [['Dashboard', 'Net Sale', up.COL.Full]]);
    });

    await test.step('3. Switch company to QA Grocery', async () => {
      await up.home(app);
      await app.useCompany('QA Grocery');
    });

    await test.step('4. Open Settings > User Access & Privileges > Configure > Roles', async () => {
      await up.openRoles(app);
    });

    await test.step("5. Look for the role; also open Invite User / edit user and check the 'Role' list", async () => {
      const n = await up.roleCount(app, role);
      await app.note(`role ${role} rows in QA Grocery: ${n}`);
      expect(n, 'per login: the role is listed in the second company').toBe(1);
      await up.editRole(app, role);
      expect((await up.flagsOf(app, 'Dashboard', 'Net Sale')).IsAll, 'the same rights in the second company (Net Sale Full)').toBe(true);
      await app.screenshot('TC_USER_015');
      await up.closeRole(app, 'No', 'esc');
      const offered = await up.inviteRoleOptions(app);   // opens Invite User only to read select#operatortype, then closes
      expect(offered, 'Invite User > Role offers the role in the second company').toContain(role);
      expect(sent(), 'nothing invited / sent').toEqual([]);
    });
  } finally {
    await app.page.unroute(SEND).catch(() => undefined);
    await test.step('6. Clean up: delete the test role', async () => {
      await app.cleanup(async () => {
        await up.removeRoles(app, [role]);
        await up.openRoles(app);
        expect(await up.roleCount(app, role), 'the test role is deleted').toBe(0);
        await up.home(app);
      });
    });
  }
});
