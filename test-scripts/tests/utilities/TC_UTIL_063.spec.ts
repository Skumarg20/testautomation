// TC_UTIL_063: Pick a transaction type (Sale)   (P2; scenario WA-02, Control Room > Transaction SMS)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: lib/crUi.ts (FE_CR_012 live: the left tab <a>Transaction SMS</a>, its panel shows 'Select SMS type') and
//   ai-projects e2e/pages/communication_setup/transaction_messages.py (seen live: the Transaction Type combobox and the
//   "Message Preview" <pre>).
// Expected 2 is the sheet's: Sale shows its message preview. ai-projects saw known defect D1 (Sale, Purchase Order and
//   Sale Order show an empty preview): while D1 is open step 7 fails on purpose.
// Safety: the channel buttons (Send Via MargBooks / Whatsapp Web / own number) are never clicked. Every save / send /
//   WhatsApp / SMS / DLT request is ABORTED and recorded; the test fails if choosing a type tried one.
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

test('Pick a transaction type (Sale)', { tag: ['@TC_UTIL_063', '@p2', '@utilities', '@transaction_sms'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_063', createsData: false });
  const page = app.page;
  const main = page.getByRole('main');
  const type = main.getByRole('combobox').first();
  const preview = main.locator('pre').first();
  const guard = await guardOutbound(page, SAVE_OR_SEND);
  const choose = async (t: string) => {
    await type.selectOption({ label: t });
    await app.sleep(1);
  };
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
      await expect(type, 'the Transaction Type select is shown').toBeVisible({ timeout: 60_000 });
    });

    await test.step('5. In Transaction Type select "Sale Return" and read the Message Preview', async () => {
      await choose('Sale Return');
      await expect(preview, 'Sale Return preview').toContainText('We have created a credit note to you as below:');
    });

    await test.step('6. Select "Purchase", then "Cancelled Invoice", reading the preview each time', async () => {
      await choose('Purchase');
      await expect(preview, 'Purchase preview').toContainText('Recently, we have made a purchase with you.');
      await choose('Cancelled Invoice');
      await expect(preview, 'Cancelled Invoice preview').toContainText('Your Invoice No.CH7889 has been cancelled.');
    });

    await test.step('7. Select "Sale" and read the preview', async () => {
      await choose('Sale');
      await app.screenshot('TC_UTIL_063_sale_preview');
      await expect(preview, 'Sale shows its message preview (known defect D1: empty)').toHaveText(/\S/);
    });

    await test.step('8. Press Esc', async () => {
      expect(guard.tried, 'choosing a type sends no save request').toEqual([]);
      await app.press('Escape');
      await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true });
    });
  } finally {
    await guard.off();
  }
});
