// TC_UTIL_050: Clone a template, give a QA- name, save   (P2; scenario EM-03, Control Room > Email Settings > Sale-Bill)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: ai-projects e2e/pages/communication_setup/email_settings.py + email_template_form.py (seen live: Name
//   #txttempname, Subject #txtsubject, checkbox "Set as default", buttons "F10 Save" / "Esc Close") and lib/crUi.ts.
// Test data the script makes itself: a NEW email template QA-EM-<ddhhmmss> under Sale-Bill (not default).
// Data notes: the sheet (and ai-projects spec N1) say an email template cannot be removed from the UI: every run leaves
//   one QA-EM-... template in QA Billing General. The sheet allows it only with QA approval on a QA company.
// Safety: requests that would send or change the sender / switches / DLT / WhatsApp are aborted; only Template/Save runs.
// Destructive (permanent template). Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

const SEND_OR_SWITCH = /(template\/updatestatus|emailpreference|emailtoken|whatsapp|templateinfo|dlt|send)/i;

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

async function toastsSince(page: Page, t0: number): Promise<string> {
  return (await getToasts(page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');
}

test('Clone a template, give a QA- name, save', { tag: ['@TC_UTIL_050', '@p2', '@utilities', '@email_settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_050', createsData: true });
  const page = app.page;
  const main = page.getByRole('main');
  const table = main.getByRole('table').first();
  const name = os.freshName('QA-EM').replace('_', '-');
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

    await test.step('6. On the "Default Template" row click "Clone"', async () => {
      await table.getByRole('row').filter({ hasText: 'Default Template' }).getByRole('link', { name: 'Clone', exact: true }).click();
      await expect(page.locator('#txttempname'), 'the clone form opens').toBeVisible({ timeout: 60_000 });
    });

    await test.step('7. Check the form: Name is empty, Subject is "Sale-Bill Invoice", "Set as default" is unticked', async () => {
      await expect(page.locator('#txttempname'), 'Name is empty').toHaveValue('');
      await expect(page.locator('#txtsubject'), 'Subject is "Sale-Bill Invoice"').toHaveValue('Sale-Bill Invoice');
      await expect(page.getByRole('checkbox', { name: 'Set as default' }), '"Set as default" is unticked').not.toBeChecked();
    });

    await test.step('8. In Name type QA-EM-<date> (e.g. QA-EM-2411)', async () => {
      await app.fill('#txttempname', name);
      await expect(page.locator('#txttempname')).toHaveValue(name);
    });

    await test.step('9. Leave "Set as default" unticked', async () => {
      await expect(page.getByRole('checkbox', { name: 'Set as default' })).not.toBeChecked();
    });

    let t0 = 0;
    await test.step('10. Press F10 (button "F10 Save")', async () => {
      t0 = await pageNow(page);
      await app.press('F10');
      await app.sleep(3);
      await expect(page.locator('#txttempname'), 'after F10 the form closes').toBeHidden({ timeout: 15_000 });
      await expect.poll(() => toastsSince(page, t0), { message: 'a success message shows', timeout: 10_000 }).toMatch(/success|saved/i);
    });

    await test.step('11. Look at the Sale-Bill template table', async () => {
      await app.screenshot('TC_UTIL_050_after_save');
      const mine = table.getByRole('row').filter({ hasText: name });
      await expect(mine, `a new row ${name} is listed under Sale-Bill`).toHaveCount(1);
      await expect(mine, 'with subject "Sale-Bill Invoice"').toContainText('Sale-Bill Invoice');
      await expect(mine, 'the new row is not the default').not.toContainText('Default Template');
      const def = table.getByRole('row').filter({ hasText: 'Default Template' });
      await expect(def, 'the "Default Template" label is on one row only').toHaveCount(1);
      await expect(def, 'the label stays on the original Sale-Bill row').toContainText('Sale-Bill Invoice');
      await expect(def).not.toContainText(name);
      expect(guard.tried, 'nothing was sent and no switch / sender changed').toEqual([]);
    });
  } finally {
    await guard.off();
    await app.press('Escape');
    await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true });
  }
});
