// TC_UTIL_058: Preview a template   (P2; scenario SM-02, Control Room > SMS Settings)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: lib/crUi.ts (FE_CR_011 live: the left tab <a>SMS Settings</a>); the SMS template list is from code
//   (sms.setting.ts ControlRoomSmsSetting: typeChange, preview -> PreviewSMSSetting popup) - never seen live.
// QUESTION: the sheet needs "DLT registration configured so SMS templates are listed". ai-projects (N4) saw only the DLT
//   banner and provider panels on a QA company without DLT; configuring DLT is tenant-wide and is NOT done here. Without
//   DLT the transaction-type select is missing and the test fails at step 5 (it does not skip).
// QUESTION: the preview icon is found by its title / tooltip "Preview" or an eye icon (not confirmed live).
// "About 300px wide" is checked as 225-375 px (300 +/- 25 %).
// Safety: the preview popup has its own send button (POST RegisterUser/SendSMSTemplate): it is never clicked, and every
//   send / save / switch / DLT request is ABORTED and recorded; the test fails if one was tried ("no SMS sent").
// Not destructive. Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';

const SAVE_OR_SEND = /(template\/save|template\/updatestatus|emailpreference|emailtoken|whatsapp|templateinfo|dlt|send)/i;
const TYPE_SELECT = 'xpath=//select[option[normalize-space()="Invoice"]]';
const PREVIEW_ICON = '[title*="preview" i], [ngbtooltip*="preview" i], [mattooltip*="preview" i], .fa-eye, [class*="preview"]';
const POPUP = 'ngb-modal-window .modal-content, mat-dialog-container';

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

test('Preview a template', { tag: ['@TC_UTIL_058', '@p2', '@utilities', '@sms_settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_058', createsData: false });
  const page = app.page;
  const main = page.getByRole('main');
  const rows = main.getByRole('table').first().getByRole('row').filter({ has: page.locator(PREVIEW_ICON) });
  const popup = page.locator(POPUP).last();
  const guard = await guardOutbound(page, SAVE_OR_SEND);
  let rowsBefore = 0;
  try {
    await test.step('1. Log in and open the company', async () => {
      await app.useCompany('QA Billing General');
    });

    await test.step('2-3. On the Dashboard click the Settings icon (top bar, id aControlRoomSetting); click "Configure" under Control Room (page /mstr/margsetup-controlroom, heading "Control Room")', async () => {
      await ui.openControlRoom(app);
    });

    await test.step('4. In the left list of the Control Room click "SMS Settings"', async () => {
      await app.click('xpath=//a[not(starts-with(@id,"menu"))][normalize-space()="SMS Settings"]');
      await app.sleep(3);
    });

    await test.step('5. Select transaction type "Invoice"', async () => {
      await app.select(TYPE_SELECT, 'Invoice');
      await app.sleep(2);
      await expect(rows.first(), 'the Invoice templates are listed (needs DLT configured)').toBeVisible({ timeout: 15_000 });
      rowsBefore = await rows.count();
    });

    await test.step('6. On a template row click the Preview icon', async () => {
      await rows.first().locator(PREVIEW_ICON).first().click();
    });

    await test.step('7. Read the preview popup', async () => {
      await expect(popup, 'a preview popup opens').toBeVisible({ timeout: 15_000 });
      await app.screenshot('TC_UTIL_058_preview');
      const box = await popup.boundingBox();
      expect(box, 'the popup has a size').toBeTruthy();
      expect(box!.width, 'a small popup, about 300px wide').toBeGreaterThanOrEqual(225);
      expect(box!.width, 'a small popup, about 300px wide').toBeLessThanOrEqual(375);
      // the popup's own text without its buttons (Close / Send ...) must hold the template's words
      let text = await popup.innerText();
      for (const b of await popup.locator('button').allInnerTexts()) if (b.trim()) text = text.replace(b.trim(), '');
      expect(text.replace(/\s+/g, ' ').trim().length, 'the popup shows the template text').toBeGreaterThan(10);
    });

    await test.step('8. Close the popup', async () => {
      await app.press('Escape');
      await expect(popup, 'the popup closes').toBeHidden({ timeout: 10_000 });
      await expect(rows.first(), 'back on the template list').toBeVisible();
      expect(await rows.count(), 'the list is unchanged').toBe(rowsBefore);
      expect(guard.tried, 'nothing saved, no SMS sent').toEqual([]);
    });
  } finally {
    await guard.off();
    await app.press('Escape');
    await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true });
  }
});
