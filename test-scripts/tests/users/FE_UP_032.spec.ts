// FE_UP_032: Unticked flags stay unticked and partly ticked rows stay partial after saving another change   (P1, Functional)
// Expected: Sale > Bill still Create+View only with Edit/Delete/Print/Cancel off; Master > Item all off; Purchase > Order View
//           on. Same after re-login.
// Source: Downloads/TestCases (3).xlsx, sheet "User Power" (new). Module: users (User Power)
// Company QA GST Billing General; role QA_UP_032_<run> made with Sale > Bill Create + View only; deleted at the end.
// TODO live: the Master row of items is assumed to be named 'Item' (may be 'Item Master').
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as up from '../../lib/userPowerSteps';

async function check(app: App, role: string, when: string): Promise<void> {
  await up.openRoles(app);
  await up.editRole(app, role);
  const bill = await up.flagsOf(app, 'Sale', 'Bill');
  await app.note(`${when}: Sale > Bill ${JSON.stringify(bill)}`);
  expect(bill.IsAdd, `${when}: Sale > Bill Create`).toBe(true);
  expect(bill.IsView, `${when}: Sale > Bill View`).toBe(true);
  for (const f of [up.COL.Edit, up.COL.Delete, up.COL.Print, up.COL.Cancel] as up.Flag[]) {
    if (f in bill) expect(bill[f], `${when}: Sale > Bill ${f} off`).toBe(false);
  }
  const item = await up.flagsOf(app, 'Master', 'Item');
  expect(Object.values(item).some(Boolean), `${when}: Master > Item all off`).toBe(false);
  expect((await up.flagsOf(app, 'Purchase', 'Order')).IsView, `${when}: Purchase > Order View on`).toBe(true);
  await app.screenshot(`FE_UP_032_${when.replace(/\W+/g, '_')}`);
  await up.closeRole(app, 'No');
}

test('Unticked and partial rows survive another save → role QA_UP_032_<run>: Sale > Bill Create+View → Edit → Purchase > Order View → Update → reopen: Bill Create+View only, Master > Item all off, Order View on → sign out/in → same',
  { tag: ['@FE_UP_032', '@p1', '@users', '@user-power'] }, async ({ app }) => {
  app.meta({ id: 'FE_UP_032', createsData: true });
  await app.useCompany(up.COMPANY);
  const role = up.roleName('032');
  try {
    await up.createRole(app, role, 'QA FE_UP_032', [['Sale', 'Bill', up.COL.Create], ['Sale', 'Bill', up.COL.View]]);
    await up.changeRole(app, role, [['Purchase', 'Order', up.COL.View, true]]);
    await check(app, role, 'after Update');
    await app.relogin({ note: 'Sign out and in' });
    await check(app, role, 'after re-login');
  } finally {
    await app.cleanup(async () => { await up.removeRoles(app, [role]); });
  }
});
