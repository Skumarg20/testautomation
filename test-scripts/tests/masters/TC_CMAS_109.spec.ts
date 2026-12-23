// TC_CMAS_109: Manufacturer without a name is refused with 'Manufacturer name' in the message   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Company: QA GST Billing General (the default QA company; the sheet says QA Billing General, 'any QA test company works').
// Manufacturer Required = Yes is set (No in the baseline; the fixture puts it back).
// Test data: none (nothing may be saved).
// Selectors: side-menu search > 'Master / Inventory Master / Manufacturer', M.F.R. Name #txtName, Create/F2, Save F10
// (backend/knowledge/inventory.yaml).
// The message is read from what the app shows after F10 (toasts and inline validation texts, window.__mbToasts), not from
// the whole page (the list behind may have a 'Manufacturer Name' column heading).
// Not destructive.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

const NAME = '#txtName';

async function home(app: App): Promise<void> {
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
}

/** Side-menu search (masters/TC_CMAS_124, passed): hover the menu, type, click the full menu path. */
async function menu(app: App, search: string, path: string): Promise<void> {
  await home(app);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true });
  await app.sleep(2);
  await app.click(`xpath=//p[normalize-space()="${path}"]`, { insideModal: true });
  await app.sleep(3);
}

/** The box (or its form group) is marked invalid by the app. */
async function flagged(app: App, sel: string): Promise<boolean> {
  return app.page.locator(sel).first().evaluate((e) => {
    const x = e as HTMLElement;
    if (/ng-invalid|is-invalid/.test(x.className) || x.getAttribute('aria-invalid') === 'true') return true;
    const g = x.closest('.form-group, .input-group, .col, [class*="col-"]');
    return !!g && !!g.querySelector('.invalid-feedback, .text-danger, .error, .errorMsg, .is-invalid');
  }).catch(() => false);
}

/** Validation texts shown now (inline errors and open alert windows), not the form's own labels. */
async function inlineErrors(app: App): Promise<string> {
  return app.page.evaluate(() => [...document.querySelectorAll('.invalid-feedback, .text-danger, .error, .errorMsg, .swal2-popup, .notifier__notification, [class*="toast"]')]
    .filter((e) => (e as HTMLElement).getClientRects().length).map((e) => ((e as HTMLElement).innerText || '').trim()).filter(Boolean).join(' | ')).catch(() => '');
}

test("Manufacturer without a name is refused with 'Manufacturer name' in the message → Manufacturer Create → M.F.R. Name empty → F10 → refused, message names 'Manufacturer name', field flagged, nothing saved",
  { tag: ['@TC_CMAS_109', '@p2', '@masters', '@manufacturer'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_109', createsData: false });

  await test.step('1. Log in and open the QA Billing General company', async () => {
    await app.useCompany(os.COMPANY);
    await app.setSetting('Manufacturer Required = Yes');
  });

  await test.step('2-3. Open Master > Inventory Master > Manufacturer, click Create; leave M.F.R. Name empty', async () => {
    await menu(app, 'Manufacturer', 'Master / Inventory Master / Manufacturer');
    await app.press('F2', { note: 'Create' });
    await app.sleep(2);
    await app.assertValue(NAME, '', { note: 'M.F.R. Name is empty' });
  });

  await test.step('4-5. Press F10 (or click Save); read the message', async () => {
    const t0 = await pageNow(app.page);
    await app.press('F10', { note: 'Save with no name' });
    await app.sleep(3);
    const said = (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');
    const inline = await inlineErrors(app);
    const isFlagged = await flagged(app, NAME);
    await app.note(`Empty name: flagged=${isFlagged}; toasts: ${said || '(none)'}; inline: ${inline || '(none)'}`);
    if (!app.failed) {
      expect(said, 'save refused: nothing added').not.toMatch(/saved successfully/i);
      expect(`${said} | ${inline}`, "the message names 'Manufacturer name' (required)").toMatch(/manufacturer name/i);
      expect(isFlagged, 'the name field is flagged').toBe(true);
    }
    await app.assertVisible(NAME, { note: 'the Create window stays open (not saved)' });
    await app.press('Escape', { note: 'Close without saving' });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await home(app);
  });
});
