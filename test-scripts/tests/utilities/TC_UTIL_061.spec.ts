// TC_UTIL_061: On/off switch   (P2; scenario SM-05, Control Room > SMS Settings)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: lib/crUi.ts (FE_CR_011 live: the left tab <a>SMS Settings</a>); the switch is from code (sms.setting.ts
//   switch() -> POST Template/UpdateStatus :311, state from GET Template/GetStatusList :299) - its place on screen is
//   UNVERIFIED (QUESTION): it is looked for as a slide toggle / role=switch / .switch checkbox in the SMS panel.
// QUESTION: the type select is looked for as the select that offers "Invoice" (the sheet's example); on a company
//   without DLT the template part of the screen may be missing and the test fails at step 5.
// READ-ONLY: the switch is never clicked (tenant-wide SMS sending). Every Template/UpdateStatus, save, send or DLT
//   request is ABORTED and recorded; the test fails if one was tried.
// Not destructive. Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Locator, Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';

const SAVE_OR_SEND = /(template\/save|template\/updatestatus|emailpreference|emailtoken|whatsapp|templateinfo|dlt|send)/i;
const TYPE_SELECT = 'xpath=//select[option[normalize-space()="Invoice"]]';
const SWITCH = 'mat-slide-toggle, [role="switch"], .switch input[type="checkbox"], .custom-switch input[type="checkbox"], .form-switch input[type="checkbox"]';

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

/** On / off of a switch element: a checkbox's checked, aria-checked, or the material "checked" class. */
async function switchState(sw: Locator): Promise<boolean | null> {
  return sw.evaluate((e) => {
    const box = (e.matches('input') ? e : e.querySelector('input[type="checkbox"]')) as HTMLInputElement | null;
    if (box) return box.checked;
    const aria = e.getAttribute('aria-checked');
    if (aria === 'true' || aria === 'false') return aria === 'true';
    if (/checked/.test(e.className)) return true;
    return null;
  });
}

test('On/off switch', { tag: ['@TC_UTIL_061', '@p2', '@utilities', '@sms_settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_061', createsData: false });
  const page = app.page;
  const main = page.getByRole('main');
  const statusLoads: string[] = [];
  page.on('request', (r) => { if (/template\/getstatuslist/i.test(r.url())) statusLoads.push(r.url()); });
  const guard = await guardOutbound(page, SAVE_OR_SEND);
  let before: boolean | null = null;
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

    await test.step('5. Select a transaction type, e.g. "Invoice"', async () => {
      await app.select(TYPE_SELECT, 'Invoice');
      await app.sleep(2);
    });

    await test.step('6. Look at the on/off switch and note its state', async () => {
      await app.screenshot('TC_UTIL_061_switch');
      await expect(main.locator(SWITCH).first(), 'the on/off switch is shown').toBeAttached({ timeout: 15_000 });
      await expect(main.locator(SWITCH).first().locator('xpath=ancestor-or-self::*[not(self::input)][1]')).toBeVisible();
      expect(statusLoads.length, 'its state was loaded from GET Template/GetStatusList').toBeGreaterThan(0);
      before = await switchState(main.locator(SWITCH).first());
      expect(before, 'the switch shows a current state (on or off)').not.toBeNull();
      await app.note(`SMS switch state: ${before ? 'ON' : 'OFF'}`);
    });

    await test.step('7. Do not click it; press Esc', async () => {
      expect(await switchState(main.locator(SWITCH).first()), 'the switch state is unchanged').toBe(before);
      await app.press('Escape');
      await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true });
      await app.sleep(2);
      expect(guard.tried, 'nothing is changed; no UpdateStatus request is sent').toEqual([]);
    });
  } finally {
    await guard.off();
  }
});
