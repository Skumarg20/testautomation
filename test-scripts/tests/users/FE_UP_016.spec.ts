// FE_UP_016: Role name with 25+ characters and special characters   (P3, Edge; Conflict - product decision on length)
// Expected: either refused with a message or saved and shown exactly as typed (not cut silently); rights and Common Rights
//           of the role save normally.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (was TC_USER_016). Module: users (User Power)
// Company QA GST Billing General. Names: 'QA_UP_016_<run>_ABCDEFGHIJKLMNOPQRS' and "QA_UP_O'Neil & <run>"; both deleted
// at the end (also a cut copy, if the app cut the name). Common Right used: 'Bill Party Name change allowed' (TODO live: label).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as up from '../../lib/userPowerSteps';

const RIGHT = 'Bill Party Name change allowed';

/** Save a role with this name; true when it is listed exactly as typed, false when refused with a message. */
async function tryName(app: App, name: string): Promise<boolean> {
  await up.openRoles(app);
  const before = await up.roleTotal(app);
  await up.newRole(app);
  await up.fillRole(app, name, 'QA FE_UP_016');
  await up.showMenu(app, 'Dashboard');
  await up.setFlag(app, 'Net Sale', up.COL.View, true);
  const said = await up.saveRole(app, { expectSaved: false });
  await app.sleep(3);
  const msg = `${said} ${await up.messages(app)}`;
  await app.note(`save of '${name}': ${msg.slice(0, 200)}`);
  await up.home(app);
  await up.openRoles(app);
  if (await up.roleCount(app, name)) {
    const snap = await up.editRole(app, name);
    expect((await up.readNameDesc(app)).name, 'stored name = typed name').toBe(name);
    expect((await up.flagsOf(app, 'Dashboard', 'Net Sale')).IsView, 'its right saved normally').toBe(true);
    expect(snap, 'RoleMenuData read').toBeTruthy();
    await up.closeRole(app, 'No');
    return true;
  }
  expect(await up.roleTotal(app), `'${name}' is not listed: it must not be saved under a cut name`).toBe(before);
  expect(msg.trim().length > 0 && !/saved successfully/i.test(msg),
    `'${name}' not listed: it must be refused with a message, not silently (got: ${msg.slice(0, 160) || '(nothing)'})`).toBe(true);
  return false;
}

test("Long and special role names → Roles > Create 'QA_UP_016_<run>_ABCDEFGHIJKLMNOPQRS' > Save → reopen: name as typed (or refused with a message) → \"QA_UP_O'Neil & <run>\" the same → its Common Rights: Bill Party Name change allowed changed > Esc > Save → reopen: saved",
  { tag: ['@FE_UP_016', '@p3', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_016', createsData: true });
  await app.useCompany(up.COMPANY);
  const long = `${up.roleName('016')}_ABCDEFGHIJKLMNOPQRS`;
  const special = `QA_UP_O'Neil & ${long.slice(10, 18)}`;
  try {
    await tryName(app, long);
    if (await tryName(app, special)) {
      // 4. Common Rights of the special-name role: change one value, Esc > Save, reopen
      await up.openRoles(app);
      await up.editRole(app, special);
      await up.openCommonRights(app);
      const want = await up.otherOption(app, RIGHT);
      await up.setRight(app, RIGHT, want);
      expect(await up.closeCommonRights(app, 'Yes'), "'Save Changes' asked").toBe(true);
      await up.closeRole(app, 'No');
      const { values } = await up.readRights(app, special, [RIGHT]);
      expect(values[RIGHT], 'Common Right of the special-name role saved').toBe(want);
    }
    await app.screenshot('FE_UP_016');
  } finally {
    await app.cleanup(async () => {
      await up.removeRoles(app, [long, special]);
      await up.removeRolesLike(app, long.slice(0, 18));      // a copy saved under a cut name, if any
    });
  }
});
