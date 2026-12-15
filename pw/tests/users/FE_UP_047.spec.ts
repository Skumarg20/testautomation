// FE_UP_047: A Common Right discarded with 'don't save' is saved later together with another Common Right   (P1, Negative; Conflict)
// Expected: only Pass Voucher on entry changed; Display Balance of keeps the old value.
// Conflict (sheet): suspected bug - the discarded value stays in the in-memory profiler and is posted with the next save,
// so Display Balance of = Debtors would be saved although the admin discarded it. A failure here is that finding.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (new). Module: users (User Power). Company QA GST Billing General;
// role QA_UP_047_<run> made by the test and deleted at the end. TODO live: option texts 'Debtors' / 'Yes'.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

const DISP = 'Display Balance of';
const PASS = 'Pass Voucher on entry';

test("Discarded Common Right is not saved later → role QA_UP_047_<run> → Common Rights: Display Balance of Debtors → Esc → don't save → Common Rights again (read) → Pass Voucher on entry Yes → Esc > Save → close → reopen: Pass Voucher Yes, Display Balance of old value",
  { tag: ['@FE_UP_047', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_047', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('047');
  try {
    await up.createRole(app, role, 'QA FE_UP_047', [['Dashboard', 'Net Sale', up.COL.View]]);
    await up.openRoles(app);
    await up.editRole(app, role);
    // 1. change Display Balance of, Esc > don't save
    await up.openCommonRights(app);
    const old = await up.readRight(app, DISP);
    expect(old, 'precondition: Display Balance of is not Debtors yet').not.toBe('Debtors');
    await up.setRight(app, DISP, 'Debtors');
    await up.closeCommonRights(app, 'No');
    // 2. same role window: Common Rights again
    await up.openCommonRights(app);
    await app.note(`Display Balance of after the discard, same window: '${await up.readRight(app, DISP)}' (old '${old}')`);
    // 3. Pass Voucher on entry > Esc > Save
    await up.setRight(app, PASS, 'Yes');
    await up.closeCommonRights(app, 'Yes');
    // 4. close, reopen
    await up.closeRole(app, 'No');
    const { values } = await up.readRights(app, role, [DISP, PASS]);
    expect(values[PASS], 'Pass Voucher on entry saved').toBe('Yes');
    expect(values[DISP], 'Display Balance of keeps the old value (suspected bug: Debtors saved)').toBe(old);
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
