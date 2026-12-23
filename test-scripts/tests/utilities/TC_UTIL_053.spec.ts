// TC_UTIL_053: Save a clone with an empty template name / subject   (P2; scenario EM-06, Control Room > Email Settings)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: ai-projects e2e/pages/communication_setup/email_template_form.py + email_messages.py (seen live: Name
//   #txttempname, Subject #txtsubject, "!" markers are links named "!" in form order (Name first), tooltip
//   "Name required !", buttons "F10 Save" / "Esc Close") and lib/crUi.ts.
// Test data: a throw-away name QA-EM-EMPTY-<ddhhmmss> typed in step 10; it must never be saved.
// Safety: Template/Save and every send / switch request is ABORTED and recorded, so even a wrong save leaves nothing;
//   "not saved" is proven by no save request being attempted at all (the refusal is the app's own, client side).
// QUESTION: with Name and Subject filled and the body empty the save is refused with no message (ai-projects N3:
//   the reason is unclear). The sheet expects that; it is asserted as written.
// Not destructive. Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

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

async function toastsSince(page: Page, t0: number): Promise<string> {
  return (await getToasts(page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');
}

test('Save a clone with an empty template name / subject', { tag: ['@TC_UTIL_053', '@p2', '@utilities', '@email_settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_053', createsData: false });
  const page = app.page;
  const main = page.getByRole('main');
  const table = main.getByRole('table').first();
  const nameBox = page.locator('#txttempname');
  const subjectBox = page.locator('#txtsubject');
  const marker = main.getByRole('link', { name: '!', exact: true });
  const name = os.freshName('QA-EM-EMPTY').replace('_', '-');
  const guard = await guardOutbound(page, SAVE_OR_SEND);
  let rowsBefore = 0;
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

    await test.step('7. Leave Name, Subject and body empty', async () => {
      await expect(nameBox, 'Name is empty').toHaveValue('');
      await expect(subjectBox, 'Subject is empty').toHaveValue('');
    });

    await test.step('8. Press F10 (F10 Save)', async () => {
      await app.press('F10');
      await app.sleep(2);
      await app.screenshot('TC_UTIL_053_empty_save');
      await expect(nameBox, 'nothing is saved: the form stays open').toBeVisible();
      expect(guard.tried, 'nothing is saved: no save request was sent').toEqual([]);
      expect(await marker.count(), 'Name and Subject get a "!" marker').toBeGreaterThanOrEqual(2);
    });

    await test.step('9. Hover the "!" marker next to Name', async () => {
      await marker.first().hover();
      await expect(page.getByRole('tooltip').filter({ hasText: 'Name required !' }), 'Name tooltip "Name required !"').toBeVisible();
    });

    await test.step('10. Type a Name and a Subject, leave the body empty, press F10 again', async () => {
      await app.fill('#txttempname', name);
      await app.fill('#txtsubject', 'QA subject');
      const t0 = await pageNow(page);
      await app.press('F10');
      await app.sleep(3);
      await expect(nameBox, 'still not saved: the form stays open').toBeVisible();
      expect(guard.tried, 'still not saved: no save request was sent').toEqual([]);
      expect(await toastsSince(page, t0), 'no toast').toBe('');
    });

    await test.step('11. Press Esc (Esc Close)', async () => {
      await page.getByRole('button', { name: 'Esc Close' }).click();
      await expect(nameBox, 'the form closes').toBeHidden();
      await expect(table.getByRole('row').filter({ hasText: name }), 'after Esc no new row is in the Sale-Bill table').toHaveCount(0);
      expect(await table.getByRole('row').count(), 'the Sale-Bill table has as many rows as before').toBe(rowsBefore);
      expect(guard.tried, 'no save or send request at all').toEqual([]);
    });
  } finally {
    await guard.off();
    await app.press('Escape');
    await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true });
  }
});
