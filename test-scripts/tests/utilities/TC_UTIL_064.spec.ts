// TC_UTIL_064: Test-number field with invalid mobile   (P2; scenario WA-03, Control Room > Transaction SMS)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: lib/crUi.ts (FE_CR_012 live: the left tab <a>Transaction SMS</a>, its panel shows 'Select SMS type'); the
//   test-number field is the component's phoneNo (TransactionsmsComponent, code KB #330b23ef).
// QUESTION: where the test-number field appears and its validation rule / message are UNVERIFIED. It is looked for by
//   formcontrolname / name / id phoneNo (or a tel box) in the Transaction SMS panel without clicking any channel
//   button; if it only shows after a channel button, the test fails at step 5. "A short number is flagged" is accepted
//   as a visible message (valid / digit / mobile / number) or the Angular invalid mark (ng-invalid) on the box.
// Safety: Send and the channel buttons are NEVER clicked. Every send / save / WhatsApp / SMS / DLT request is ABORTED
//   and recorded; the test fails if one was tried ("No message is sent").
// Not destructive. Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';
import { safeClear } from '../../lib/safety';

const SAVE_OR_SEND = /(template\/save|template\/updatestatus|emailpreference|emailtoken|whatsapp|templateinfo|dlt|send|sms)/i;
const PHONE = 'input[formcontrolname="phoneNo"], input[name="phoneNo"], input#phoneNo, input[type="tel"]';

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

test('Test-number field with invalid mobile', { tag: ['@TC_UTIL_064', '@p2', '@utilities', '@transaction_sms'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_064', createsData: false });
  const page = app.page;
  const main = page.getByRole('main');
  const phone = main.locator(PHONE).first();
  const guard = await guardOutbound(page, SAVE_OR_SEND);
  try {
    await test.step('1. Log in and open the company', async () => {
      await app.useCompany('QA Billing General');
    });

    await test.step('2-3. On the Dashboard click the Settings icon (top bar, id aControlRoomSetting); click "Configure" under Control Room (page /mstr/margsetup-controlroom, heading "Control Room")', async () => {
      await ui.openControlRoom(app);
    });

    await test.step('4. In the left list of the Control Room click "Transaction SMS"', async () => {
      await app.click('xpath=//a[not(starts-with(@id,"menu"))][normalize-space()="Transaction SMS"]');
      await app.waitText('Select SMS type');
    });

    await test.step('5. Find the test mobile number field (phoneNo)', async () => {
      await expect(phone, 'the test mobile number field is shown').toBeVisible({ timeout: 15_000 });
    });

    await test.step('6. Type 12345 (too short), then abcdefghij', async () => {
      await phone.click();
      await phone.pressSequentially('12345', { delay: 40 });
      await page.keyboard.press('Tab');                   // leave the box: the check runs on blur / touch
      await app.sleep(1);
      await app.screenshot('TC_UTIL_064_short_number');
      const said = await main.getByText(/valid|digit|mobile number|phone number/i).count();
      const cls = String(await phone.getAttribute('class') ?? '');
      expect(said > 0 || /ng-invalid/.test(cls), 'a short number (12345) is flagged').toBe(true);

      // letters: typed into an emptied box; none may be accepted
      await safeClear(phone, page);                       // never Delete / fill(''): lib/safety.ts
      await expect(phone).toHaveValue('');
      await phone.click();
      await phone.pressSequentially('abcdefghij', { delay: 40 });
      await app.sleep(1);
    });

    await test.step('7. Look at the field and any message; do not press Send', async () => {
      await app.screenshot('TC_UTIL_064_letters');
      expect(await phone.inputValue(), 'letters are not accepted').not.toMatch(/[a-z]/i);
      expect(guard.tried, 'no message is sent').toEqual([]);
    });

    await test.step('8. Press Esc', async () => {
      await app.press('Escape');
      await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true });
      await app.sleep(1);
      expect(guard.tried, 'no message is sent').toEqual([]);
    });
  } finally {
    await guard.off();
  }
});
