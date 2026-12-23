// TC_CMAS_110: Manufacturer invalid e-mail, phone or website is flagged   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Company: QA GST Billing General (the default QA company; the sheet says QA Billing General, 'any QA test company works').
// Manufacturer Required = Yes is set (No in the baseline; the fixture puts it back).
// Test data: the name QA_MFR_Bad_<time> (instead of the fixed QA_MFR_Bad), so a row left by an earlier run cannot hide the
// result; nothing may be saved (the clean-up deletes it if it was).
// Selectors: side-menu search > 'Master / Inventory Master / Manufacturer', M.F.R. Name #txtName, F2 / F10
// (backend/knowledge/inventory.yaml); list row Delete (masters/TC_CMAS_090).
// TODO live: Email ID, Mobile and Website have no known ids (KB: isValidEmail / isValidPhone / isValidWebsite); found by
// their labels in the same form as #txtName; 'More Option' is ticked only when they are not shown without it.
// QUESTION: if the Mobile box takes digits only, 'abc' leaves it empty; the sheet still expects it flagged invalid.
// Not destructive (nothing saved).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

const NAME = '#txtName';
const field = (text: string) =>
  `xpath=(//*[@id="txtName"]/ancestor::*[.//*[starts-with(normalize-space(text()),"${text}")]][1]//*[not(self::script)][starts-with(normalize-space(text()),"${text}")]/following::*[self::input or self::textarea][1])[1]`;
const MORE = 'xpath=(//*[@id="txtName"]/ancestor::*[.//*[contains(normalize-space(text()),"More Option")]][1]//*[contains(normalize-space(text()),"More Option")])[1]';
const rowX = (name: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[normalize-space()="${name}"]]`;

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

async function mfrList(app: App, search?: string): Promise<void> {
  await menu(app, 'Manufacturer', 'Master / Inventory Master / Manufacturer');
  if (search) {
    await app.fill('input[placeholder="Search here.."]', search, { optional: true, note: `Search ${search}` });
    await app.sleep(2.5);
  }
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

async function closeWindow(app: App): Promise<void> {
  if (await app.page.locator('ngb-modal-window:visible').count()) {
    await app.press('Escape', { note: 'Close the Manufacturer window' });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
  }
}

test('Manufacturer invalid e-mail, phone or website is flagged → Manufacturer Create QA_MFR_Bad, e-mail qa@, mobile abc, website not a site → F10 → each flagged invalid → save refused, not listed',
  { tag: ['@TC_CMAS_110', '@p3', '@masters', '@manufacturer'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_110', createsData: false });
  const mfr = os.freshName('QA_MFR_Bad');

  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting('Manufacturer Required = Yes');
    });

    await test.step('2-3. Open Master > Inventory Master > Manufacturer, click Create; M.F.R. Name: QA_MFR_Bad', async () => {
      await mfrList(app);
      await app.press('F2', { note: 'Create' });
      await app.sleep(2);
      await app.fill(NAME, mfr, { note: `M.F.R. Name ${mfr}` });
      if (!(await app.page.locator(field('Email')).first().isVisible().catch(() => false))) {
        await app.click(MORE, { note: 'More Option (shows the contact boxes)' });
        await app.sleep(1.5);
      }
    });

    await test.step('4-6. Email ID: qa@; Mobile: abc; Website: not a site', async () => {
      await app.fill(field('Email'), 'qa@', { note: 'Email ID: qa@' });
      await app.fill(field('Mobile'), 'abc', { note: 'Mobile: abc' });
      await app.fill(field('Website'), 'not a site', { note: 'Website: not a site' });
    });

    let said = '';
    await test.step('7. Press F10 (or click Save)', async () => {
      const t0 = await pageNow(app.page);
      await app.press('F10', { note: 'Save' });
      await app.sleep(3);
      said = (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');
      await app.note(`F10: the app said: ${said || '(nothing)'}`);
    });

    await test.step('8. Look at each field', async () => {
      const f = { email: await flagged(app, field('Email')), mobile: await flagged(app, field('Mobile')), website: await flagged(app, field('Website')) };
      await app.note(`Flagged: ${JSON.stringify(f)}`);
      if (!app.failed) {
        expect(f.email, 'Email ID is flagged invalid').toBe(true);
        expect(f.mobile, 'Mobile is flagged invalid').toBe(true);
        expect(f.website, 'Website is flagged invalid').toBe(true);
        expect(said, 'save refused').not.toMatch(/saved successfully/i);
      }
      await closeWindow(app);
      await mfrList(app, mfr);
      const n = await app.page.locator(`xpath=${rowX(mfr)}`).count();
      if (!app.failed) expect(n, `${mfr} is not listed`).toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await closeWindow(app);
      await mfrList(app, mfr);
      await app.click(`xpath=${rowX(mfr)}`, { optional: true });
      await app.click(`xpath=${rowX(mfr)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Clean-up: delete ${mfr} (only if it was saved)` });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(2);
      await home(app);
    });
  }
});
