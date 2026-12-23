// TC_UTIL_065: Close without saving   (P2; scenario WA-04, Control Room > Transaction SMS)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: lib/crUi.ts (Settings gear a#aControlRoomSetting > Control Room > Configure, live 14-Dec-2026); the left tab
// 'Transaction SMS' as utilities/FE_CR_012 (<a> in the left list, panel 'Select SMS type'); the panel (seen live by
// ai-projects, e2e_specs/email-sms-whatsapp-setup.md): "Select SMS type" buttons Send Via MargBooks / Send Via Whatsapp
// Web / Integrate Your Own WhatsApp Businees Number, and the combobox "Transaction Type" (Sale selected by default;
// Sale Return, Purchase, ...). The SMS type is read as the state (class / aria-pressed / checked) of those three buttons.
// SAFETY: during the whole test every non-GET request whose address says Save / Update / WhatsappConfig /
// WhatsappTemplate (Profiler/WhatsappConfigSave, WhatsappTemplateSave, Control Room saves) is refused (aborted) and counted: nothing can be saved, and the count is the sheet's "no save request".
// Never pressed: the SMS type buttons (they change the tenant's sending channel).
// "UNVERIFIED: unsaved-change prompt": if Esc shows the Control Room's "Save Changes ?" question, "Don't Save" is chosen
// (the sheet's "close without saving") and the log says so.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's "e.g. QA Billing General", trade:all).
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as ui from '../../lib/crUi';

const TAB = 'xpath=//a[not(starts-with(@id,"menu"))][normalize-space()="Transaction SMS"]';
const TYPE = 'xpath=(//*[normalize-space(text())="Transaction Type"]/following::select[1])[1]';
const SAVE_URL = (u: URL) => /save|update|whatsappconfig|whatsapptemplate/i.test(u.pathname);

/** The three "Select SMS type" buttons with their selection state (class, aria-pressed, a checked input inside). */
async function smsType(app: App): Promise<string> {
  const s = await app.page.evaluate(() => {
    const want = /Send Via MargBooks|Send Via Whatsapp Web|Integrate Your Own/i;
    const els = [...document.querySelectorAll('button, a, label, [role=button]')]
      .filter((e) => (e as HTMLElement).getClientRects().length && want.test(((e as HTMLElement).innerText || '').trim()) && ((e as HTMLElement).innerText || '').length < 80);
    return els.map((e) => {
      const inp = e.querySelector('input') as HTMLInputElement | null;
      return `${((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()} [class=${(e.getAttribute('class') || '').trim()}; pressed=${e.getAttribute('aria-pressed') || ''}; checked=${inp ? inp.checked : ''}]`;
    });
  });
  expect(s.length, `the three "Select SMS type" buttons are shown (${JSON.stringify(s)})`).toBeGreaterThanOrEqual(3);
  return s.join(' | ');
}

/** The selected Transaction Type (text of the selected option). */
async function transactionType(app: App): Promise<string> {
  return app.page.locator(TYPE).evaluate((e) => {
    const s = e as HTMLSelectElement;
    return (s.options[s.selectedIndex]?.text || '').trim();
  });
}

async function openTransactionSms(app: App): Promise<void> {
  await ui.openControlRoom(app);
  await app.click(TAB, { note: 'Control Room left list: Transaction SMS' });
  await app.waitText('Select SMS type');
  await app.sleep(2);
}

test('Close without saving',
  { tag: ['@TC_UTIL_065', '@p2', '@utilities', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_065', createsData: false });
  const page = app.page;
  const sent: string[] = [];
  const guard = async (route: Route) => {
    if (route.request().method() === 'GET') return route.fallback();
    sent.push(`${route.request().method()} ${route.request().url()}`);
    console.log(`  [blocked] ${route.request().method()} ${route.request().url()} (TC_UTIL_065 saves nothing)`);
    return route.abort();
  };
  let typeBefore = '';
  let ttBefore = '';

  try {
    await test.step('1. Log in and open the company', async () => {
      await page.route(SAVE_URL, guard);
      await app.useCompany(os.COMPANY);
      await os.home(app);
      // a service worker would send the app's calls past page.route (ai-projects N5): unregister it and reload first
      await page.evaluate(async () => {
        const sw = navigator.serviceWorker;
        if (sw) for (const r of await sw.getRegistrations()) await r.unregister();
      }).catch(() => undefined);
      await app.reload({ note: 'Reload: the page is no longer served by the service worker' });
      await os.home(app);
    });

    await test.step('2-3. On the Dashboard click the Settings icon (top bar, id aControlRoomSetting); click "Configure" under Control Room (page /mstr/margsetup-controlroom, heading "Control Room")', async () => {
      await ui.openControlRoom(app);
      expect(page.url(), 'the Control Room page is open').toMatch(/margsetup-controlroom/i);
    });

    await test.step('4. In the left list of the Control Room click "Transaction SMS"', async () => {
      await app.click(TAB, { note: 'Transaction SMS' });
      await app.waitText('Select SMS type');
      await app.sleep(2);
      typeBefore = await smsType(app);
      ttBefore = await transactionType(app);
      await app.note(`Before: SMS type ${typeBefore}; Transaction Type '${ttBefore}'`);
    });

    await test.step('5. Change Transaction Type to "Purchase"', async () => {
      sent.length = 0;   // count from the change on
      await app.select(TYPE, 'Purchase', { note: 'Transaction Type = Purchase' });
      await app.sleep(1.5);
      expect(await transactionType(app), 'Transaction Type now shows Purchase').toBe('Purchase');
    });

    await test.step('6. Press Esc to close the Control Room without saving', async () => {
      await app.press('Escape', { note: 'Esc: close the Control Room' });
      await app.sleep(2);
      if (await os.seen(app, 'Save Changes ?')) {
        await app.note('Esc asked "Save Changes ?": Don\'t Save (close without saving)');
        await app.click(ui.DONT_SAVE_BTN, { insideModal: true, note: "Don't Save" });
        await app.sleep(3);
      }
      await os.home(app);
      expect(sent, 'no save request is sent on close').toEqual([]);
    });

    await test.step('7. Reopen Control Room > Transaction SMS', async () => {
      await openTransactionSms(app);
    });

    await test.step('8. Read the SMS type and Transaction Type', async () => {
      const typeAfter = await smsType(app);
      const ttAfter = await transactionType(app);
      await app.note(`After: SMS type ${typeAfter}; Transaction Type '${ttAfter}'`);
      expect(typeAfter, 'on reopen the SMS type is unchanged').toBe(typeBefore);
      expect(ttAfter, 'Transaction Type is back to its default (Sale)').toBe('Sale');
      expect(sent, 'no save request was sent at all').toEqual([]);
    });
  } finally {
    await page.unroute(SAVE_URL, guard).catch(() => undefined);
    for (let i = 0; i < 2 && (await page.locator('ngb-modal-window:visible').count().catch(() => 0)); i++) await page.keyboard.press('Escape').catch(() => undefined);
    await page.keyboard.press('Escape').catch(() => undefined);
    await page.locator('xpath=//ngb-modal-window//button[normalize-space()="Don\'t Save"]').first().click({ timeout: 3000 }).catch(() => undefined);
  }
  await os.home(app);
});
