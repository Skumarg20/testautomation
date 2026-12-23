// TC_UTIL_060: Save a clone with empty name   (P2; scenario SM-04, Control Room > SMS Settings)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: lib/crUi.ts (FE_CR_011 live: the left tab <a>SMS Settings</a>); the SMS template list / form is from code
//   (sms.setting.ts ControlRoomSmsSetting, form field tempname) - never seen live.
// QUESTION: the sheet needs "DLT registration configured so SMS templates are listed" (ai-projects N4: not configured on
//   the QA company seen). DLT is NOT configured here; without it the test fails at step 5.
// QUESTION: the required-name rule and message are UNVERIFIED: "flagged as required" is accepted as a visible
//   "required" text or the Angular invalid mark (ng-invalid) on the Name box.
// Test data: none saved. Safety: Template/Save and every send / switch / DLT request is ABORTED and recorded, so the
//   refusal must be the app's own (no save request attempted at all).
// Not destructive. Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';

const SAVE_OR_SEND = /(template\/save|template\/updatestatus|emailpreference|emailtoken|whatsapp|templateinfo|dlt|send)/i;
const TYPE_SELECT = 'xpath=//select[option[normalize-space()="Invoice"]]';
const CLONE_ICON = '[title*="clone" i], [ngbtooltip*="clone" i], [mattooltip*="clone" i], .fa-clone, .fa-copy, a:text-is("Clone")';
const NAME_BOX = '[formcontrolname="tempname"], #txttempname';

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

test('Save a clone with empty name', { tag: ['@TC_UTIL_060', '@p2', '@utilities', '@sms_settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_060', createsData: false });
  const page = app.page;
  const main = page.getByRole('main');
  const rows = main.getByRole('table').first().getByRole('row');
  const nameBox = page.locator(NAME_BOX).first();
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
      await expect(main.locator(CLONE_ICON).first(), 'the Invoice templates are listed (needs DLT configured)').toBeVisible({ timeout: 15_000 });
      rowsBefore = await rows.count();
    });

    await test.step('6. Click the Clone icon (or New)', async () => {
      await main.locator(CLONE_ICON).first().click();
      await expect(nameBox, 'the clone form opens').toBeVisible({ timeout: 15_000 });
    });

    await test.step('7. Clear Name', async () => {
      await app.fill(NAME_BOX, '');
      await expect(nameBox, 'Name is empty').toHaveValue('');
    });

    await test.step('8. Click Save', async () => {
      await page.getByRole('button', { name: /^\s*(F10\s*)?Save\s*$/i }).last().click();
      await app.sleep(2);
      await app.screenshot('TC_UTIL_060_empty_name');
      await expect(nameBox, 'Save is refused: the form stays open').toBeVisible();
      expect(guard.tried, 'Save is refused: no save request was sent').toEqual([]);
      const said = await page.getByText(/required/i).count();
      const cls = String(await nameBox.getAttribute('class') ?? '');
      expect(said > 0 || /ng-invalid/.test(cls), 'Name is flagged as required').toBe(true);
    });

    await test.step('9. Close the form without saving', async () => {
      // the form's own Close / Cancel (an Esc could also leave the Control Room)
      await page.getByRole('button', { name: /^\s*(Esc\s*)?(Close|Cancel)\s*$/i }).last().click();
      await expect(nameBox, 'the form closes').toBeHidden({ timeout: 10_000 });
      expect(await rows.count(), 'no new template row appears').toBe(rowsBefore);
      expect(guard.tried, 'nothing was saved').toEqual([]);
    });
  } finally {
    await guard.off();
    await app.press('Escape');
    await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true });
  }
});
