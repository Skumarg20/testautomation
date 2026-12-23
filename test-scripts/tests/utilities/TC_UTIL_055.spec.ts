// TC_UTIL_055: Close a dirty clone without saving   (P2; scenario EM-08, Control Room > Email Settings > Sale-Bill)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: ai-projects e2e/pages/communication_setup/*.py (Name #txttempname, Subject #txtsubject, "+ New", "Clone",
//   "Esc Close") and lib/crUi.ts.
// Test data: a throw-away name QA-DIRTY-<ddhhmmss>, never saved.
// Expected 3 is the sheet's: the Clone form should open with Name EMPTY. ai-projects saw known defect D2 (the
//   discarded name shows): while D2 is open this step fails on purpose.
// Safety: Template/Save and every send / switch request is ABORTED and recorded.
// Not destructive. Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';

const SAVE_OR_SEND = /(template\/save|template\/updatestatus|emailpreference|emailtoken|whatsapp|templateinfo|dlt|send|sms)/i;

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

test('Close a dirty clone without saving', { tag: ['@TC_UTIL_055', '@p2', '@utilities', '@email_settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_055', createsData: false });
  const page = app.page;
  const main = page.getByRole('main');
  const table = main.getByRole('table').first();
  const nameBox = page.locator('#txttempname');
  const name = os.freshName('QA-DIRTY').replace('_', '-');
  const guard = await guardOutbound(page, SAVE_OR_SEND);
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

    await test.step('6. Click "+ New"', async () => {
      await main.getByRole('button', { name: '+ New' }).click();
      await expect(nameBox, 'the template form opens').toBeVisible({ timeout: 60_000 });
    });

    await test.step('7. Type Name QA-DIRTY-<date> and a Subject', async () => {
      await app.fill('#txttempname', name);
      await app.fill('#txtsubject', 'QA dirty subject');
      await expect(nameBox).toHaveValue(name);
    });

    await test.step('8. Press Esc (Esc Close) without saving', async () => {
      await page.getByRole('button', { name: 'Esc Close' }).click();
      await app.sleep(1);
      await expect(page.locator('ngb-modal-window'), 'no confirmation is asked').toHaveCount(0);
      await expect(nameBox, 'the form closes').toBeHidden();
      await expect(main.getByRole('heading', { name: 'Sale-Bill', exact: true }), 'back to the type list (Sale-Bill)').toBeVisible();
    });

    await test.step('9. Look at the Sale-Bill table', async () => {
      await expect(table.getByRole('row').filter({ hasText: name }), `${name} is not listed`).toHaveCount(0);
      expect(guard.tried, 'nothing was saved: no save request was sent').toEqual([]);
    });

    await test.step('10. Click "Clone" on the Default Template row, read Name, then press Esc', async () => {
      await table.getByRole('row').filter({ hasText: 'Default Template' }).getByRole('link', { name: 'Clone', exact: true }).click();
      await expect(nameBox).toBeVisible({ timeout: 60_000 });
      await app.screenshot('TC_UTIL_055_clone_after_discard');
      const shown = await nameBox.inputValue();
      await page.getByRole('button', { name: 'Esc Close' }).click();
      await expect(nameBox).toBeHidden();
      expect(shown, 'the Clone form opens with Name empty (known defect D2: it shows the discarded name)').toBe('');
    });
  } finally {
    await guard.off();
    await app.press('Escape');
    await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true });
  }
});
