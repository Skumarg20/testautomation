// FE_UP_052: Text Common Right containing an apostrophe or delimiter (' # ^ | ~ $) is refused or stored exactly   (P2, Negative; Conflict)
// Expected: refused with a message, or saved exactly; other powers unchanged; no silent failure.
// Conflict (sheet): code concatenates the string into SQL - an apostrophe can break the UPDATE (error swallowed, nothing
// saved, no message); a delimiter can corrupt the split on read and shift other powers.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (new). Module: users (User Power). Company QA GST Billing General;
// role QA_UP_052_<run> made by the test and deleted at the end. Text power used: 'Edit upto Days (Sales Credit)' (TODO live).
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

const FIELD = 'Edit upto Days (Sales Credit)';

test("Apostrophe / # / ^ in a text Common Right → role QA_UP_052_<run> → Common Rights: Edit upto Days = 7' > Esc > Save → reopen: refused with a message or 7' exactly, other powers unchanged → same with 7#1 and 7^1",
  { tag: ['@FE_UP_052', '@p2', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_052', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('052');
  try {
    await up.createRole(app, role, 'QA FE_UP_052', [['Dashboard', 'Net Sale', up.COL.View]]);
    for (const value of ["7'", '7#1', '7^1']) {
      const start = await up.readRights(app, role, [FIELD]);
      await up.openRoles(app);
      await up.editRole(app, role);
      await up.openCommonRights(app);
      await up.setRight(app, FIELD, value);
      const typed = await up.readRight(app, FIELD);
      await up.closeCommonRights(app, 'Yes');
      await app.sleep(2);
      const msg = await up.messages(app);
      await up.closeRole(app, 'No');
      const end = await up.readRights(app, role, [FIELD]);
      const diff = start.snap && end.snap ? up.diffRoleData(start.snap, end.snap) : ['(no snapshot)'];
      await app.note(`${value}: box took '${typed}', after reopen '${end.values[FIELD]}', message '${msg.slice(0, 160)}', changes ${diff.join('; ') || '(none)'}`);
      const stored = end.values[FIELD] === typed;
      const refused = !stored && msg.trim().length > 0;
      expect(stored || refused, `${value}: saved exactly or refused with a message (no silent failure)`).toBe(true);
      expect(up.touched(diff).rights.length, `${value}: other powers unchanged (at most this one changed)`).toBeLessThanOrEqual(1);
      expect(up.touched(diff).menus, `${value}: menu rights unchanged`).toEqual([]);
    }
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
