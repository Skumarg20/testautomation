// TC_AUTH_022: Super admin sees the full menu   (P2)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none. Uses the run's shared signed-in session (the QA account is super admin) and the default QA company
// (os.COMPANY = QA GST Billing General; the sheet says "any QA test company"). Only reads; the Settings panel is closed
// with Esc. Local Storage is read in the page, values are never printed.
// Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import { find } from '../../lib/locators';
import * as os from '../../lib/outstandingSteps';

const TOP_MENU = ['Dashboard', 'Master', 'Sale', 'Purchase', 'Accounting Trans.', 'Stock Management', 'Banking',
  'Staff Register', 'Report', 'Other Products', 'CRM', 'Utilities & Tools', 'Online Store'];
const wrapped = (name: string) => JSON.stringify({ key: name, session: 'mb-session' });

test('Super admin sees the full menu → 13 top-level menus, header icons Settings / Shortcut / History, Settings panel with User Access & Privileges and Control Room',
  { tag: ['@TC_AUTH_022', '@p2', '@auth', '@roles'] }, async ({ app }) => {
  app.meta({ id: 'TC_AUTH_022', createsData: false });
  const page = app.page;
  await app.useCompany(os.COMPANY);
  await app.openScreen('dashboard');

  let names: string[] = [];
  await test.step('1. Look at the top menu bar', async () => {
    await expect(await find(page, 'nav.dashboard'), 'top menu bar shown').toBeVisible();
  });

  await test.step('2. Read each top-level menu name left to right', async () => {
    // the top-level entries (a.menulink / a.dropdown-toggle) in page order, visible only
    names = await page.locator('a.menulink:visible, a.dropdown-toggle:visible').evaluateAll(
      (els) => els.map((e) => ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean));
    const inOrder = names.filter((n) => TOP_MENU.includes(n)).filter((n, i, a) => a.indexOf(n) === i);
    expect(inOrder, 'top menu shows, left to right: ' + TOP_MENU.join(', ')).toEqual(TOP_MENU);
  });

  await test.step('3. Look at the header icons on the right: Settings, Shortcut, History', async () => {
    await expect(page.locator('#aControlRoomSetting').first(), 'Settings icon (#aControlRoomSetting)').toBeVisible();
    await expect(page.locator('#aShortCutSetting').first(), 'Shortcut icon (#aShortCutSetting)').toBeVisible();
    await expect(page.locator('#openRecentHistory').first(), 'History icon (#openRecentHistory)').toBeVisible();
  });

  await test.step('4. Click the Settings icon and read the panel; press Esc', async () => {
    await page.locator('#aControlRoomSetting').first().click();
    await expect(page.getByText('User Access & Privileges').first(), 'panel lists "User Access & Privileges"').toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Control Room').first(), 'panel lists "Control Room"').toBeVisible();
    await app.press('Escape');
  });

  await test.step('5. Optional: F12 > Application > Local Storage > LoggedInUserInfo, count UserLoginData.menuData entries', async () => {
    const count = await page.evaluate((k) => {
      const raw = window.localStorage.getItem(k);
      if (raw === null) return -1;
      const info = JSON.parse(raw) as { UserLoginData?: { menuData?: unknown[] } };
      const md = info.UserLoginData?.menuData;
      return Array.isArray(md) ? md.length : -2;
    }, wrapped('LoggedInUserInfo'));
    expect(count, 'LoggedInUserInfo with UserLoginData.menuData is in Local Storage').toBeGreaterThanOrEqual(0);
    // QUESTION: the sheet says "about 447 items for super admin (count may change with plan)"; the sheet value is asserted.
    expect(count, 'menuData has about 447 items for super admin').toBe(447);
  });

  await os.home(app);
});
