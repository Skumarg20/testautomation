// TC_UTIL_059: Clone a template with a QA- name, save, delete   (P2; scenario SM-03, Control Room > SMS Settings)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Selectors: lib/crUi.ts (FE_CR_011 live: the left tab <a>SMS Settings</a>); the SMS template list / form is from code
//   (sms.setting.ts ControlRoomSmsSetting: New, edit, clone, preview, deleteTemplate, switch, saveData; form field
//   tempname; Template/Save) - never seen live.
// Test data the script makes itself: a NEW SMS template QA-SMS-<ddhhmmss> under Invoice (not default), deleted in step 10.
// QUESTION: the sheet needs "DLT registration configured so SMS templates are listed" (ai-projects N4: not configured on
//   the QA company seen). DLT is tenant-wide and is NOT configured here; without it the test fails at step 5.
// QUESTION: the default template row is taken as the row that shows "Default"; the Clone / Delete icons by title /
//   tooltip / icon class; the delete confirmation by Yes / OK / Delete (not confirmed live).
// Safety: every send / switch (Template/UpdateStatus) / DLT / WhatsApp / email-preference request is ABORTED and
//   recorded (only Template/Save and the delete run). No SMS is sent.
// Destructive (creates and deletes a template; the delete needs writes allowed). Written 16-Dec-2026 from the sheet
// steps; NOT run yet.
import type { Page, Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import * as ui from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';
import { getToasts, guardedClick, pageNow } from '../../lib/safety';

const SEND_OR_SWITCH = /(template\/updatestatus|emailpreference|emailtoken|whatsapp|templateinfo|dlt|send)/i;
const TYPE_SELECT = 'xpath=//select[option[normalize-space()="Invoice"]]';
const CLONE_ICON = '[title*="clone" i], [ngbtooltip*="clone" i], [mattooltip*="clone" i], .fa-clone, .fa-copy, a:text-is("Clone")';
const DELETE_ICON = '[title*="delete" i], [ngbtooltip*="delete" i], [mattooltip*="delete" i], .fa-trash, .fa-trash-o, [class*="trash"], [class*="delete"]';
const NAME_BOX = '[formcontrolname="tempname"], #txttempname';
const CONFIRM = 'xpath=//ngb-modal-window//button[normalize-space()="Yes" or normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Delete"]';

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

test('Clone a template with a QA- name, save, delete', { tag: ['@TC_UTIL_059', '@p2', '@utilities', '@sms_settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_059', createsData: true });
  const page = app.page;
  const main = page.getByRole('main');
  const table = main.getByRole('table').first();
  const name = os.freshName('QA-SMS').replace('_', '-');
  const mine = table.getByRole('row').filter({ hasText: name });
  const defaults = table.getByRole('row').filter({ hasText: /\bDefault\b/ });
  const nameBox = page.locator(NAME_BOX).first();
  const guard = await guardOutbound(page, SEND_OR_SWITCH);
  let defaultText = '';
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
      await expect(defaults, 'the Invoice list has one default template (needs DLT configured)').toHaveCount(1, { timeout: 15_000 });
      defaultText = (await defaults.first().innerText()).replace(/\s+/g, ' ').trim();
    });

    await test.step('6. Click the Clone icon on the default template', async () => {
      await defaults.first().locator(CLONE_ICON).first().click();
      await expect(nameBox, 'the clone form opens').toBeVisible({ timeout: 15_000 });
    });

    await test.step('7. In Name type QA-SMS-<date>; leave "Set as default" unticked', async () => {
      await app.fill(NAME_BOX, name);
      await expect(nameBox).toHaveValue(name);
      await expect(page.getByRole('checkbox', { name: /Set as default/i }), '"Set as default" is unticked').not.toBeChecked();
    });

    let t0 = 0;
    await test.step('8. Click Save', async () => {
      t0 = await pageNow(page);
      await page.getByRole('button', { name: /^\s*(F10\s*)?Save\s*$/i }).last().click();
      await app.sleep(3);
      await expect.poll(() => toastsSince(page, t0), { message: 'after Save a success message shows', timeout: 10_000 }).toMatch(/success|saved/i);
    });

    await test.step('9. Look for the new row in the list', async () => {
      await app.screenshot('TC_UTIL_059_saved');
      await expect(mine, `${name} is listed under Invoice`).toHaveCount(1, { timeout: 10_000 });
      await expect(mine, 'the new template is not the default').not.toContainText(/\bDefault\b/);
      await expect(defaults, 'the default template keeps its default flag').toHaveCount(1);
      expect((await defaults.first().innerText()).replace(/\s+/g, ' ').trim(), 'the default row is still the original one').toBe(defaultText);
    });

    await test.step('10. Click the delete icon on QA-SMS-<date> and confirm', async () => {
      await guardedClick(mine.locator(DELETE_ICON).first(), 'delete the QA-SMS template');
      await app.click(CONFIRM, { insideModal: true, note: 'confirm the delete' });
      await app.sleep(3);
    });

    await test.step('11. Look at the list again', async () => {
      await app.screenshot('TC_UTIL_059_deleted');
      await expect(mine, `after delete ${name} is no longer listed`).toHaveCount(0, { timeout: 10_000 });
      await expect(defaults, 'the default template is still there').toHaveCount(1);
      expect(guard.tried, 'no SMS sent and no switch changed').toEqual([]);
    });
  } finally {
    await guard.off();
    await app.press('Escape');
    await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true });
  }
});
