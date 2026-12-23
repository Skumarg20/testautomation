// TC_UTIL_052: Delete the cloned template   (P2; scenario EM-05, Control Room > Email Settings > Sale-Bill)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: ai-projects e2e/pages/communication_setup/*.py and lib/crUi.ts.
// Test data the script makes itself: its OWN template QA-EM-<ddhhmmss> (cloned from the Sale-Bill default, not
//   default), then deletes it. It does not depend on the template TC_UTIL_050 left.
// Expected "If no delete control exists, record it as a gap (spec N1)": step 6 ASSERTS a delete control on the row, so
//   a missing control fails the test with that message (the gap is recorded as a failure, not skipped). In that case
//   the QA-EM template stays (no delete path exists).
// QUESTION: the delete control and its confirmation were never seen (UNVERIFIED: no delete path for email templates
//   in the code KB or live). The script looks for an icon / link titled or named Delete / Remove / trash and
//   confirms with Yes / OK / Delete in the app's popup.
// Destructive (creates and deletes a template; runs only with writes allowed: the delete guard refuses otherwise).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';
import { guardedClick } from '../../lib/safety';

const SEND_OR_SWITCH = /(template\/updatestatus|emailpreference|emailtoken|whatsapp|templateinfo|dlt|send)/i;
const DELETE_CONTROL = '[title*="delete" i], [title*="remove" i], [ngbtooltip*="delete" i], [mattooltip*="delete" i], '
  + '.fa-trash, .fa-trash-o, [class*="trash"], [class*="delete"], a:text-matches("^\\s*(Delete|Remove)\\s*$", "i"), '
  + 'button:text-matches("^\\s*(Delete|Remove)\\s*$", "i")';
const CONFIRM = 'xpath=//ngb-modal-window//button[normalize-space()="Yes" or normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Delete"]';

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

test('Delete the cloned template', { tag: ['@TC_UTIL_052', '@p2', '@utilities', '@email_settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_052', createsData: true });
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
    });

    await test.step('6. On the QA-EM-<date> row look for a delete control (icon / link)', async () => {
      await app.screenshot('TC_UTIL_052_row_controls');
      await expect(mine.locator(DELETE_CONTROL).first(),
        'GAP (spec N1): the QA-EM row has no delete control').toBeVisible({ timeout: 5_000 });
    });

    await test.step('7. If present, click it and confirm', async () => {
      await guardedClick(mine.locator(DELETE_CONTROL).first(), 'delete the QA-EM template');
      await app.click(CONFIRM, { insideModal: true, note: 'confirm the delete' });
      await app.sleep(3);
    });

    await test.step('8. Look at the Sale-Bill template table', async () => {
      await app.screenshot('TC_UTIL_052_after_delete');
      await expect(mine, `${name} is no longer listed under Sale-Bill`).toHaveCount(0, { timeout: 10_000 });
      const def = table.getByRole('row').filter({ hasText: 'Default Template' });
      await expect(def, 'the default Sale-Bill template is still listed').toHaveCount(1);
      await expect(def).toContainText('Sale-Bill Invoice');
      expect(guard.tried, 'nothing was sent and no switch / sender changed').toEqual([]);
    });
  } finally {
    await guard.off();
    await app.press('Escape');
    await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true });
  }
});
