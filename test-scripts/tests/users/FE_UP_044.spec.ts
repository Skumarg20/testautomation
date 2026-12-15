// FE_UP_044: Common Rights of each type keep their state: dropdown, Yes/No, number, multi-select, empty   (P1, Functional)
// Expected: each value shows exactly as saved, including No, 0 and empty Series; nothing reverts to the default (365 for
//           Edit upto Days, '' for series).
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (new). Module: users (User Power). Company QA GST Billing General;
// role QA_UP_044_<run> made by the test and deleted at the end.
// TODO live: labels / option texts ('Cash & Banks', 'No'), the Series Allowed picker and how an empty series shows.
import { test, expect } from '../../lib/fixtures';
import * as up from '../../lib/userPowerSteps';

const SET: [string, string][] = [
  ['Display Balance of', 'Cash & Banks'],
  ['Pass Voucher on entry', 'No'],
  ['Edit upto Days (Receipt)', '0'],
  ['Bill Party Name change allowed', 'No'],
];
const SERIES = 'Series Allowed';

test('Common Rights of every type are kept → role QA_UP_044_<run> → Common Rights: Display Balance of Cash & Banks, Pass Voucher on entry No, Edit upto Days (Receipt) 0, Series Allowed 2 series, Bill Party Name change allowed No → Esc > Save > Update → reopen: each as saved → Series Allowed empty > Esc > Save → reopen: empty',
  { tag: ['@FE_UP_044', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_044', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('044');
  try {
    await up.createRole(app, role, 'QA FE_UP_044', [['Dashboard', 'Net Sale', up.COL.View]]);
    // 1-2. set the values, Esc > Save, Update
    await up.openRoles(app);
    await up.editRole(app, role);
    await up.openCommonRights(app);
    for (const [l, v] of SET) await up.setRight(app, l, v);
    const series = await up.setSeries(app, SERIES, 2);
    await app.note(`Series Allowed shows '${series}' with 2 series`);
    expect(series, 'two series chosen').not.toBe('');
    await up.closeCommonRights(app, 'Yes');
    await up.saveRole(app);

    // 3. reopen
    const { values } = await up.readRights(app, role, [...SET.map(([l]) => l), SERIES]);
    for (const [l, v] of SET) expect(values[l], `${l} as saved`).toBe(v);
    expect(values[SERIES], 'Series Allowed as saved (2 series)').toBe(series);

    // 4. clear Series Allowed > Esc > Save; reopen
    await up.openRoles(app);
    await up.editRole(app, role);
    await up.openCommonRights(app);
    await up.setSeries(app, SERIES, 0);
    await up.closeCommonRights(app, 'Yes');
    await up.closeRole(app, 'No');
    const again = await up.readRights(app, role, [...SET.map(([l]) => l), SERIES]);
    expect(again.values[SERIES], 'Series Allowed empty').toBe('');
    for (const [l, v] of SET) expect(again.values[l], `${l} still as saved`).toBe(v);
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
