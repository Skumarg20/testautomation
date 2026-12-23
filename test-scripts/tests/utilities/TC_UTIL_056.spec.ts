// TC_UTIL_056: Add New Email Sender dialog: fill invalid / valid, Cancel   (P2; scenario EM-09, Email Settings > Email Preference)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: ai-projects e2e/pages/communication_setup/email_settings.py (Email Preference seen live: "Default Domain",
//   noreply@margbooks.com, table NAME / EMAIL ADDRESS / STATUS / ACTION, row "Marg Books Default" / "System Verified" /
//   "Default") and lib/crUi.ts. The dialog "Add New Email Sender" (Name, Email Address, Cancel / Save) is from the KB doc
//   Email_Integration_v1.0.docx: never seen live.
// QUESTION: ai-projects saw NO add-sender button on the garments QA company. Step 7 asserts the button (the sheet's
//   "If an add-sender button is shown"): when it is absent the test fails there, it does not skip.
// QUESTION: the invalid-address message of the dialog is unknown: "flagged" is accepted as a visible message with
//   "valid" in it or the Angular invalid mark (ng-invalid) on the Email Address box.
// Safety: Save is NEVER pressed (it sends a verification mail). Every Template/SaveEmailPreference, email token, send,
//   WhatsApp, DLT and template save request is ABORTED and recorded; the test fails if one was tried.
// Not destructive. Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';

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

test('Add New Email Sender dialog: fill invalid / valid, Cancel', { tag: ['@TC_UTIL_056', '@p2', '@utilities', '@email_settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_056', createsData: false });
  const page = app.page;
  const main = page.getByRole('main');
  const senders = main.getByRole('table').first();
  const dialog = page.locator('ngb-modal-window, mat-dialog-container, [role="dialog"]').filter({ hasText: 'Add New Email Sender' }).first();
  const nameBox = dialog.locator('xpath=.//*[normalize-space()="Name"]/following::input[1]').first();
  const emailBox = dialog.locator('xpath=.//*[normalize-space()="Email Address"]/following::input[1]').first();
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

    await test.step('5. Click the type link "Email Preference"', async () => {
      await main.getByRole('link', { name: 'Email Preference', exact: true }).first().click();
      await app.sleep(2);
    });

    await test.step('6. Look at the sender table', async () => {
      await app.screenshot('TC_UTIL_056_email_preference');
      await expect(main.getByText('Default Domain').first(), '"Default Domain" is shown').toBeVisible();
      await expect(main, 'mails are sent through noreply@margbooks.com').toContainText('noreply@margbooks.com');
      for (const col of ['NAME', 'EMAIL ADDRESS', 'STATUS', 'ACTION']) {
        await expect(senders, `the sender table has the column ${col}`).toContainText(new RegExp(col, 'i'));
      }
      const def = senders.getByRole('row').filter({ hasText: 'Marg Books Default' });
      await expect(def, 'row "Marg Books Default"').toHaveCount(1);
      await expect(def, 'status "System Verified"').toContainText('System Verified');
      await expect(def, 'action "Default"').toContainText(/\bDefault\b/);
      rowsBefore = await senders.getByRole('row').count();
    });

    await test.step('7. If an add-sender button is shown, click it to open "Add New Email Sender"', async () => {
      const add = main.getByRole('button', { name: /add|new/i }).first();
      await expect(add, 'an add-sender button is shown (none was seen live on a garments QA company)').toBeVisible({ timeout: 5_000 });
      await add.click();
      await expect(dialog, 'the dialog "Add New Email Sender" opens').toBeVisible({ timeout: 15_000 });
    });

    await test.step('8. Type Name QA Sender and Email Address not-an-email', async () => {
      await nameBox.click();
      await nameBox.pressSequentially('QA Sender', { delay: 30 });
      await emailBox.click();
      await emailBox.pressSequentially('not-an-email', { delay: 30 });
      await nameBox.click();   // leave the box: the check runs on blur / touch
      await app.sleep(1);
      await app.screenshot('TC_UTIL_056_invalid_address');
      const message = await dialog.getByText(/valid/i).count();
      const cls = String(await emailBox.getAttribute('class') ?? '');
      expect(message > 0 || /ng-invalid/.test(cls), 'the invalid address is flagged and not accepted').toBe(true);
    });

    await test.step('9. Replace the address with a valid one, e.g. qa.sender@example.com', async () => {
      await app.fill(`xpath=//*[self::ngb-modal-window or self::mat-dialog-container or @role="dialog"][contains(., "Add New Email Sender")]//*[normalize-space()="Email Address"]/following::input[1]`, 'qa.sender@example.com');
      await expect(emailBox).toHaveValue('qa.sender@example.com');
    });

    await test.step('10. Click Cancel', async () => {
      await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
      await expect(dialog, 'after Cancel the dialog closes').toBeHidden();
      expect(await senders.getByRole('row').count(), 'no new sender row appears').toBe(rowsBefore);
      await expect(senders.getByRole('row').filter({ hasText: 'qa.sender@example.com' })).toHaveCount(0);
      expect(guard.tried, 'no verification mail is sent (no sender save / send request)').toEqual([]);
    });
  } finally {
    await guard.off();
    await app.press('Escape');
    await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true });
  }
});
