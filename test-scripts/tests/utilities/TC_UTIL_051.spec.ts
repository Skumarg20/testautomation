// TC_UTIL_051: Edit the cloned template subject   (P2; scenario EM-04, Control Room > Email Settings > Sale-Bill)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: ai-projects e2e/pages/communication_setup/*.py (Name #txttempname, Subject #txtsubject, "F10 Save",
//   "Esc Close") and lib/crUi.ts.
// Test data the script makes itself: its OWN template QA-EM-<ddhhmmss> (cloned from the Sale-Bill default, not default,
//   as TC_UTIL_050 does) instead of depending on the one TC_UTIL_050 left.
// Data notes: an email template cannot be removed from the UI (ai-projects spec N1): every run leaves one QA-EM-...
//   template in QA Billing General. The sheet marks the case destructive.
// QUESTION: ai-projects saw "no edit control on the row; clicking the name did nothing visible" (UNVERIFIED in the
//   sheet). The script clicks the row's name as the sheet says; if the form does not open the test fails there.
// Destructive (permanent template). Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';

const SEND_OR_SWITCH = /(template\/updatestatus|emailpreference|emailtoken|whatsapp|templateinfo|dlt|send)/i;
const EDITED = 'QA subject edited';

async function guardOutbound(page: Page, re: RegExp): Promise<{ tried: string[]; off: () => Promise<void> }> {
  const tried: string[] = [];
  const handler = async (route: Route) => {
    const r = route.request();
    const u = new URL(r.url());
    if (r.method() !== 'GET' && re.test(u.pathname + u.search)) {
      tried.push(`${r.method()} ${r.url()}`);
      await route.abort();
    } else await route.fallback();
  };
  await page.route('**/*', handler);
  return { tried, off: () => page.unroute('**/*', handler) };
}

test('Edit the cloned template subject', { tag: ['@TC_UTIL_051', '@p2', '@utilities', '@email_settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_051', createsData: true });
  const page = app.page;
  const main = page.getByRole('main');
  const table = main.getByRole('table').first();
  const name = os.freshName('QA-EM').replace('_', '-');
  const mine = table.getByRole('row').filter({ hasText: name });
  const guard = await guardOutbound(page, SEND_OR_SWITCH);
  try {
    await test.step('1. Log in and open the company', async () => {
      await app.useCompany('QA Billing General');
    });

    await test.step('2-3. On the Dashboard click the Settings icon (top bar, id aControlRoomSetting); click "Configure" under Control Room (page /mstr/margsetup-controlroom, heading "Control Room")', async () => {
      await ui.openControlRoom(app);
    });

    await test.step('4. In the left list of the Control Room click "Email Settings"', async () => {
      await app.click('xpath=//a[not(starts-with(@id,"menu"))][normalize-space()="Email Settings"]');
      await app.waitText('Email Preference');
    });

    await test.step('5. Click the type link "Sale-Bill"', async () => {
      await main.getByRole('link', { name: 'Sale-Bill', exact: true }).first().click();
      await expect(main.getByRole('heading', { name: 'Sale-Bill', exact: true })).toBeVisible();
    });

    await test.step('Precondition: the QA-EM-<date> template exists under Sale-Bill (made here: Clone on the default row, Name, F10)', async () => {
      await table.getByRole('row').filter({ hasText: 'Default Template' }).getByRole('link', { name: 'Clone', exact: true }).click();
      await expect(page.locator('#txttempname')).toBeVisible({ timeout: 60_000 });
      await app.fill('#txttempname', name);
      await expect(page.getByRole('checkbox', { name: 'Set as default' }), 'the clone is not the default').not.toBeChecked();
      await app.press('F10');
      await expect(page.locator('#txttempname')).toBeHidden({ timeout: 15_000 });
      await expect(mine, 'the test template is listed').toHaveCount(1);
      await expect(mine).toContainText('Sale-Bill Invoice');
    });

    await test.step('6. Open the QA-EM-<date> row for edit (click the row / name)', async () => {
      await mine.getByText(name, { exact: true }).first().click();
      await expect(page.locator('#txttempname'), 'the template opens for edit').toBeVisible({ timeout: 15_000 });
      await expect(page.locator('#txttempname'), 'it is the QA-EM template').toHaveValue(name);
    });

    await test.step('7. Change Subject to "QA subject edited"', async () => {
      await app.fill('#txtsubject', EDITED);
      await expect(page.locator('#txtsubject')).toHaveValue(EDITED);
    });

    await test.step('8. Press F10 (F10 Save)', async () => {
      await app.press('F10');
      await expect(page.locator('#txttempname'), 'the form closes after the save').toBeHidden({ timeout: 15_000 });
      await app.screenshot('TC_UTIL_051_after_edit');
      await expect(mine, 'the new subject shows in the SUBJECT column of the QA-EM row').toContainText(EDITED);
    });

    await test.step('9. Reopen the row and read Subject', async () => {
      await mine.getByText(name, { exact: true }).first().click();
      await expect(page.locator('#txttempname')).toHaveValue(name, { timeout: 15_000 });
      await expect(page.locator('#txtsubject'), 'reopening shows the new subject (really saved)').toHaveValue(EDITED);
      await page.getByRole('button', { name: 'Esc Close' }).click();
      await expect(page.locator('#txttempname')).toBeHidden();
      const def = table.getByRole('row').filter({ hasText: 'Default Template' });
      await expect(def, 'the default Sale-Bill template is still the one default row').toHaveCount(1);
      await expect(def, 'its subject is unchanged').toContainText('Sale-Bill Invoice');
      await expect(def).not.toContainText(EDITED);
      expect(guard.tried, 'nothing was sent and no switch / sender changed').toEqual([]);
    });
  } finally {
    await guard.off();
    await app.press('Escape');
    await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true });
  }
});
