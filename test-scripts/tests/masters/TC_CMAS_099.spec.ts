// TC_CMAS_099: Category margin above 99.99 is refused   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Company: QA Grocery instead of the sheet's QA Billing General ('any QA test company works'): Category Master = Yes is its
// QA baseline (masters/TC_CMAS_101); the precondition is still set (the fixture puts any change back).
// Test data the script makes itself: a NEW category QA_Cat_M_<time> (instead of the fixed QA_Cat_M); deleted at the end.
// Selectors: side-menu search, Category #txtCategoryName, F2 / F10, list row Edit/Delete (masters/TC_CMAS_090, 101).
// TODO live: the Margin box has no known id (KB: margin Range 0..99.99); it is found by its label 'Margin'.
// QUESTION: the sheet does not know whether 100 is blocked on the screen or only by the server, nor the message text; the
// spec accepts either (field flagged, or an error message) but requires that no 'Saved Successfully' comes.
// Destructive: creates one category, deleted again.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

const COMPANY = 'QA Grocery';
// the 'Margin' box of the same form as the name box (the nearest block around #txtCategoryName that has a 'Margin' label)
const MARGIN = 'xpath=(//*[@id="txtCategoryName"]/ancestor::*[.//*[contains(normalize-space(text()),"Margin")]][1]//*[not(self::script)][contains(normalize-space(text()),"Margin")]/following::input[1])[1]';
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

async function categoryList(app: App, search?: string): Promise<void> {
  await menu(app, 'Category', 'Master / Inventory Master / Category');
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

async function saidSince(app: App, t0: number): Promise<string> {
  return (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');
}

test('Category margin above 99.99 is refused → Category Create QA_Cat_M → Margin 100 → F10 refused, not saved → Margin 99.99 → Record Saved Successfully → reopened shows 99.99',
  { tag: ['@TC_CMAS_099', '@p3', '@masters', '@category'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_099', createsData: true });
  const cat = os.freshName('QA_Cat_M');

  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(COMPANY);   // QA Grocery: see the note at the top
      await app.ensureSetting('Category Master = Yes');
    });

    await test.step('2-4. Open Master > Inventory Master > Category, click Create; type Category Name QA_Cat_M; in Margin type 100', async () => {
      await categoryList(app);
      await app.press('F2', { note: 'Create' });
      await app.sleep(2);
      await app.fill('#txtCategoryName', cat, { note: `Category Name ${cat}` });
      await app.fill(MARGIN, '100', { note: 'Margin 100' });
    });

    await test.step('5-6. Press F10 (or click Save); read the message / field state', async () => {
      const t0 = await pageNow(app.page);
      await app.press('F10', { note: 'Save with Margin 100' });
      await app.sleep(4);
      const said = await saidSince(app, t0);
      const isFlagged = await flagged(app, MARGIN);
      await app.note(`Margin 100: field flagged=${isFlagged}; the app said: ${said || '(nothing)'}`);
      if (!app.failed) {
        expect(said, 'Margin 100 is not saved').not.toMatch(/saved successfully/i);
        expect(isFlagged || /margin|range|99\.99|invalid|between|greater|exceed/i.test(said),
          'Margin 100 is refused (field flagged or server range error)').toBe(true);
      }
    });

    await test.step('7-8. Change Margin to 99.99; press F10 (or click Save)', async () => {
      await app.fill(MARGIN, '99.99', { note: 'Margin 99.99' });
      await app.press('F10', { note: 'Save with Margin 99.99' });
      await app.waitText('Record Saved Successfully');
      await app.sleep(2);
      if (await app.page.locator('ngb-modal-window:visible').count()) {
        await app.press('Escape', { note: 'Close the (cleared) Create window' });
        await app.click('#btnYes', { optional: true, insideModal: true });
        await app.sleep(1.5);
      }
    });

    await test.step('9. Reopen QA_Cat_M and read Margin', async () => {
      await categoryList(app, cat);
      await app.click(`xpath=${rowX(cat)}`);
      await app.click(`xpath=${rowX(cat)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${cat}` });
      await app.sleep(2.5);
      const m = await app.readValue(MARGIN, 'margin');
      if (!app.failed) expect(Number(m.replace(/,/g, '')), 'the reopened category shows Margin 99.99').toBe(99.99);
      await app.press('Escape');
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(1.5);
    });
  } finally {
    await app.cleanup(async () => {
      if (await app.page.locator('ngb-modal-window:visible').count()) {
        await app.press('Escape');
        await app.click('#btnYes', { optional: true, insideModal: true });
      }
      await categoryList(app, cat);
      await app.click(`xpath=${rowX(cat)}`, { optional: true });
      await app.click(`xpath=${rowX(cat)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Delete ${cat}` });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(2);
      await home(app);
    });
  }
});
