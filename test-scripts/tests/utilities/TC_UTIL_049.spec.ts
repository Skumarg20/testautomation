// TC_UTIL_049: Select a transaction type (Sale Bill)   (P2; scenario EM-02, Control Room > Email Settings)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: ai-projects e2e/pages/communication_setup/*.py (seen live on a garments QA company, 2026-10-09) and the
//   Control Room path of lib/crUi.ts (FE_CR_010 live: the left tab is <a>Email Settings</a>, its panel shows 'Email Preference').
// Test data: none (read-only). Company: QA Billing General (the sheet's example).
// Safety: every non-GET request that would save or send (template save, sender, WhatsApp, DLT, send) is aborted
//   and recorded; the test fails if the screen tried one ("Nothing is saved").
// Not destructive. Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';

const SAVE_OR_SEND = /(template\/save|template\/updatestatus|emailpreference|emailtoken|whatsapp|templateinfo|dlt|send|sms)/i;

/** Aborts (and records) every non-GET request whose path matches `re`. */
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

test('Select a transaction type (Sale Bill)', { tag: ['@TC_UTIL_049', '@p2', '@utilities', '@email_settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_049', createsData: false });
  const page = app.page;
  const main = page.getByRole('main');
  const guard = await guardOutbound(page, SAVE_OR_SEND);
  try {
    await test.step('1. Log in and open the company', async () => {
      await app.useCompany('QA Billing General');
    });

    await test.step('2-3. On the Dashboard click the Settings icon (top bar, id aControlRoomSetting); click "Configure" under Control Room (page /mstr/margsetup-controlroom, heading "Control Room")', async () => {
      await ui.openControlRoom(app);
      expect(page.url(), 'the Control Room page is open').toContain('/mstr/margsetup-controlroom');
    });

    await test.step('4. In the left list of the Control Room click "Email Settings"', async () => {
      await app.click('xpath=//a[not(starts-with(@id,"menu"))][normalize-space()="Email Settings"]');
      await app.waitText('Email Preference');
    });

    await test.step('5. Click the type link "Sale-Bill"', async () => {
      await main.getByRole('link', { name: 'Sale-Bill', exact: true }).first().click();
      await app.sleep(2);
    });

    await test.step('6. Look at the heading and the template table', async () => {
      await app.screenshot('TC_UTIL_049_sale_bill_templates');
      await expect(main.getByRole('heading', { name: 'Sale-Bill', exact: true }), 'heading "Sale-Bill"').toBeVisible();
      await expect(main.getByRole('button', { name: '+ New' }), 'a "+ New" button').toBeVisible();
      const table = main.getByRole('table').first();
      await expect(table, 'the table has the column NAME').toContainText(/NAME/i);
      await expect(table, 'the table has the column SUBJECT').toContainText(/SUBJECT/i);
      const row = table.getByRole('row').filter({ hasText: 'Default Template' });
      await expect(row, 'exactly one row is labelled "Default Template"').toHaveCount(1);
      await expect(row, 'default row name "Sale-Bill"').toContainText('Sale-Bill');
      await expect(row, 'default row subject "Sale-Bill Invoice"').toContainText('Sale-Bill Invoice');
      await expect(row.getByRole('link', { name: 'Clone', exact: true }), 'the row has the link "Clone"').toBeVisible();
      await expect(row.getByRole('link', { name: 'Attach File', exact: true }), 'the row has the link "Attach File"').toBeVisible();
      expect(guard.tried, 'Nothing is saved: no save / send request was made').toEqual([]);
    });
  } finally {
    await guard.off();
    await app.press('Escape');
    await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true });
  }
});
