// TC_USER_016: Role name length limit and special characters   (P2, boundary; NEEDS DECISION on the limit)
// Source: test-cases/library/users.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// The limit and the allowed characters are unknown (no maxlength seen on #txtrolenamep), so the sheet allows outcomes:
//   100 characters: saved exactly as typed (within the limit), or refused / cut WITH a clear message - never a server error;
//   special characters: refused with a message, or saved and shown exactly as typed - no broken grid, no script run.
// Each outcome branch asserts what the sheet says for it.
// QUESTION: what is the allowed role-name length and character set? Then assert the one decided outcome.
// Test data the script makes itself: names start with QA_UP_USER_016_<run> (the sheet's 'QA-Role_#&<>'' keeps its
// special characters after that prefix, so the role helpers may delete it); every QA_UP_USER_016_<run>* role is deleted.
// Company: QA GST Billing General. Destructive: creates and deletes its own roles.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as up from '../../lib/userPowerSteps';
import { watchToasts } from '../../lib/outstandingSteps';

interface Outcome { saved: boolean; said: string; statuses: number[]; stored: string[] }

/** Messages shown besides the Role Configurations window itself: other windows / alerts and the field's own
 *  validation text (TODO live: the validation element; none is known, the usual Angular/Bootstrap ones are read). */
async function shownMessages(app: App): Promise<string> {
  const wins = (await app.page.locator('ngb-modal-window:visible, .swal2-popup:visible').allInnerTexts().catch(() => [] as string[]))
    .filter((t) => !/Role Configurations/i.test(t));
  const field = await app.page.locator('ngb-modal-window:visible :is(.invalid-feedback, .text-danger, mat-error, .error-msg):visible')
    .allInnerTexts().catch(() => [] as string[]);
  return [...wins, ...field].join(' | ').replace(/\s+/g, ' ').trim();
}

/** Roles > Create > name, Dashboard > Net Sale Full > F10; what happened. */
async function tryName(app: App, base: string, name: string): Promise<Outcome> {
  const statuses: number[] = [];
  const onResp = (r: import('@playwright/test').Response) => { if (/UserConfiguration\/RoleSave/i.test(r.url())) statuses.push(r.status()); };
  app.page.on('response', onResp);
  await up.openRoles(app);
  const before = await up.roleNamesLike(app, base);
  await up.newRole(app);
  await up.fillRole(app, name, 'QA TC_USER_016');
  await up.showMenu(app, 'Dashboard');
  await up.setFlag(app, 'Net Sale', up.COL.Full, true);
  const toasts = watchToasts(app);
  await up.saveRole(app, { expectSaved: false });
  await app.sleep(3);
  const said = `${await toasts()} ${await shownMessages(app)}`.trim();
  app.page.off('response', onResp);
  await up.home(app);
  await up.openRoles(app);
  const stored = (await up.roleNamesLike(app, base)).filter((n) => !before.includes(n));
  await app.note(`name typed (${name.length}): ${name} | said: ${said} | RoleSave status: ${statuses.join(',')} | new rows: ${stored.join(' ; ')}`);
  return { saved: /Role Saved Successfully/i.test(said), said, statuses, stored };
}

test('Role name length limit and special characters',
  { tag: ['@TC_USER_016', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'TC_USER_016', createsData: true });
  const base = up.roleName('USER_016');
  const long = (`${base}_` + 'L'.repeat(100)).slice(0, 100);
  const special = `${base}-Role_#&<>'`;
  const dialogs: string[] = [];
  const onDialog = (d: import('@playwright/test').Dialog) => { dialogs.push(d.message()); d.dismiss().catch(() => undefined); };
  app.page.on('dialog', onDialog);
  let first: Outcome | null = null;
  let second: Outcome | null = null;
  try {
    await test.step('1. Log in and open the QA company (e.g. QA Billing General)', async () => {
      await app.useCompany(up.COMPANY);
    });

    await test.step("2-3. Click the Settings icon (top right of the dashboard); in 'Dashboard setting' find 'User Access & Privileges' and click 'Configure' (screen 'User List', URL /mstr/usermaster); click the 'Roles' tab (columns S.No., Role, Description, Action)", async () => {
      await up.openRoles(app);
    });

    await test.step("4-5. Click 'Create'; in 'Role *' type a 100-character name, tick Dashboard > Net Sale Full, press F10", async () => {
      expect(long.length, 'the name typed is 100 characters').toBe(100);
      first = await tryName(app, base, long);
    });

    await test.step('6. Note whether it saves, is cut, or shows a message', async () => {
      const o = first!;
      expect(o.statuses.filter((s) => s >= 500), 'no server error on RoleSave').toEqual([]);
      expect(o.said, 'no server error message').not.toMatch(/Internal Server|exception|something went wrong/i);
      if (o.saved) {
        expect(o.stored.length, 'saved: one new row').toBe(1);
        if (o.stored[0] !== long) {
          // cut: allowed only with a clear message besides the save toast
          expect(long.startsWith(o.stored[0]), `cut name is the start of the typed name ('${o.stored[0]}')`).toBe(true);
          expect(o.said.replace(/Role Saved Successfully/ig, '').trim(), 'a cut name comes with a clear message').not.toBe('');
        }
      } else {
        expect(o.stored, 'refused: no new row').toEqual([]);
        expect(o.said, 'refused with a clear message').not.toBe('');
      }
    });

    await test.step("7. Repeat with a name containing special characters: QA-Role_#&<>'", async () => {
      second = await tryName(app, base, special);
      const o = second!;
      expect(o.statuses.filter((s) => s >= 500), 'no server error on RoleSave').toEqual([]);
      expect(dialogs, 'no script run (no browser alert)').toEqual([]);
      if (o.saved) {
        expect(o.stored, 'saved and shown in the grid exactly as typed').toEqual([special]);
        expect(await up.roleCount(app, special), 'the grid row shows the exact name (grid not broken)').toBe(1);
      } else {
        expect(o.stored, 'refused: no new row').toEqual([]);
        expect(o.said, 'refused with a message').not.toBe('');
      }
      await app.screenshot('TC_USER_016_grid');
    });

    await test.step('8. Reopen each saved role and compare the name', async () => {
      const saved = [...first!.stored, ...second!.stored];
      for (const n of saved) {
        await up.openRoles(app);
        await up.editRole(app, n);
        expect((await up.readNameDesc(app)).name, `reopened name equals the grid name '${n}'`).toBe(n);
        await up.closeRole(app, 'No', 'esc');
      }
      if (second!.saved) expect(second!.stored[0], 'special characters kept exactly as typed').toBe(special);
      expect(dialogs, 'no script run (no browser alert)').toEqual([]);
    });
  } finally {
    app.page.off('dialog', onDialog);
    await test.step('9. Delete every role made by the test', async () => {
      await app.cleanup(async () => {
        await up.removeRolesLike(app, base);
        await up.openRoles(app);
        expect(await up.roleNamesLike(app, base), 'no test role left').toEqual([]);
        await up.home(app);
      });
    });
  }
});
