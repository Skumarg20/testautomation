// TC_UTIL_054: CC / BCC with an invalid email   (P2; scenario EM-07, Control Room > Email Settings > Sale-Bill > + New)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: ai-projects e2e/pages/communication_setup/email_template_form.py (seen live: CC box #chipListemailcc,
//   toast "Please Enter A Valid Email Id!" - lower case in the DOM, so matched case-blind) and lib/crUi.ts.
// QUESTION: the BCC box id #chipListemailbcc is assumed from the CC one (only CC was seen live; the sheet says
//   "BCC behaviour assumed the same as CC").
// Test data: none saved. Safety: Template/Save and every send / switch request is ABORTED and recorded.
// Not destructive. Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';
import { getToasts, pageNow } from '../../lib/safety';

const SAVE_OR_SEND = /(template\/save|template\/updatestatus|emailpreference|emailtoken|whatsapp|templateinfo|dlt|send|sms)/i;
const INVALID_EMAIL = /Please Enter A Valid Email Id!/i;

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

test('CC / BCC with an invalid email', { tag: ['@TC_UTIL_054', '@p2', '@utilities', '@email_settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_054', createsData: false });
  const page = app.page;
  const main = page.getByRole('main');
  const table = main.getByRole('table').first();
  const nameBox = page.locator('#txttempname');
  const guard = await guardOutbound(page, SAVE_OR_SEND);
  let rowsBefore = 0;

  /** Type an address in a chip box and press Enter; the toast must say it is invalid and no chip is added. */
  const refused = async (box: string, address: string, what: string) => {
    const el = page.locator(box);
    const t0 = await pageNow(page);
    await el.click();
    await el.pressSequentially(address, { delay: 40 });
    await el.press('Enter');
    await expect.poll(() => toastsSince(page, t0), { message: `${what}: error toast "Please Enter A Valid Email Id!"`, timeout: 8_000 })
      .toMatch(INVALID_EMAIL);
    await expect(el, `${what} stays empty`).toHaveValue('');
    await expect(main.getByText(address, { exact: true }), `${what}: no chip is added for the invalid text`).toHaveCount(0);
  };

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
      await expect(table.getByRole('row').filter({ hasText: 'Default Template' })).toHaveCount(1);
      rowsBefore = await table.getByRole('row').count();
    });

    await test.step('6. Click "+ New"', async () => {
      await main.getByRole('button', { name: '+ New' }).click();
      await expect(nameBox, 'the template form opens').toBeVisible({ timeout: 60_000 });
    });

    await test.step('7. Click the CC field, type not-an-email and press Enter', async () => {
      await refused('#chipListemailcc', 'not-an-email', 'CC');
    });

    await test.step('8. Click the BCC field, type abc@ and press Enter', async () => {
      await refused('#chipListemailbcc', 'abc@', 'BCC');
      await app.screenshot('TC_UTIL_054_cc_bcc_refused');
    });

    await test.step('9. Press Esc (Esc Close)', async () => {
      await page.getByRole('button', { name: 'Esc Close' }).click();
      await expect(nameBox, 'the form closes').toBeHidden();
      expect(await table.getByRole('row').count(), 'no new row in the table').toBe(rowsBefore);
      expect(guard.tried, 'nothing is saved: no save / send request was sent').toEqual([]);
    });
  } finally {
    await guard.off();
    await app.press('Escape');
    await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true });
  }
});
