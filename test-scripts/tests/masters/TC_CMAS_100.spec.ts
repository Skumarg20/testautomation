// TC_CMAS_100: Duplicate Category name is refused   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Company: QA Grocery instead of the sheet's QA Billing General ('any QA test company works'): Category Master = Yes is its
// QA baseline (masters/TC_CMAS_101); the precondition is still set (the fixture puts any change back).
// Test data the script makes itself: the precondition category (sheet: QA_Cat_1 from TC_CMAS_097) is a NEW category
// QA_Cat_100_<time>, saved first; the case then tries to save the same name again. Deleted at the end.
// Selectors: side-menu search, Category #txtCategoryName, F2 / F10, list row Delete (masters/TC_CMAS_090, 101).
// Expected (sheet): client check marks the name as duplicate and puts the focus back on it, OR the server refuses
// (ErrCategoryalreadyexits; text not known). The spec accepts either and requires no second 'Saved Successfully'.
// Destructive: creates one category, deleted again.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

const COMPANY = 'QA Grocery';
const NAME = '#txtCategoryName';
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

async function closeWindow(app: App): Promise<void> {
  if (await app.page.locator('ngb-modal-window:visible').count()) {
    await app.press('Escape', { note: 'Close the Create window' });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
  }
}

/** List rows (outside windows) whose cell shows exactly `name`, counted once per row. */
async function rowCount(app: App, name: string): Promise<number> {
  return app.page.evaluate((n) => new Set([...document.querySelectorAll('[role=row][row-index]')]
    .filter((r) => !r.closest('ngb-modal-window') && [...r.querySelectorAll('[col-id]')].some((c) => ((c as HTMLElement).innerText || '').trim() === n))
    .map((r) => r.getAttribute('row-index'))).size, name).catch(() => -1);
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

test('Duplicate Category name is refused → Category QA_Cat_100 saved → Create again with the same name → Tab → F10 → flagged duplicate or refused by the server → only one in the list',
  { tag: ['@TC_CMAS_100', '@p2', '@masters', '@category'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_100', createsData: true });
  const cat = os.freshName('QA_Cat_100');

  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(COMPANY);   // QA Grocery: see the note at the top
      await app.ensureSetting('Category Master = Yes');
      // precondition data: the category that already exists
      await categoryList(app);
      await app.press('F2', { note: 'Create (precondition category)' });
      await app.sleep(2);
      await app.fill(NAME, cat, { note: `Category Name ${cat}` });
      await app.press('F10', { note: 'Save' });
      await app.waitText('Record Saved Successfully');
      await app.sleep(2);
      await closeWindow(app);
    });

    await test.step('2-3. Open Master > Inventory Master > Category, click Create; type Category Name QA_Cat_1', async () => {
      await categoryList(app);
      await app.press('F2', { note: 'Create' });
      await app.sleep(2);
      await app.fill(NAME, cat, { note: `Category Name ${cat} (again)` });
    });

    let t0 = 0;
    await test.step('4. Press Tab', async () => {
      t0 = await pageNow(app.page);
      await app.press('Tab', { target: NAME });
      await app.sleep(2);
    });

    await test.step('5. Press F10 (or click Save)', async () => {
      await app.press('F10', { note: 'Save the duplicate' });
      await app.sleep(4);
      const said = (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');
      const isFlagged = await flagged(app, NAME);
      const focusOnName = await app.page.evaluate(() => document.activeElement?.id === 'txtCategoryName').catch(() => false);
      await app.note(`Duplicate: flagged=${isFlagged}, focus on name=${focusOnName}; the app said: ${said || '(nothing)'}`);
      if (!app.failed) {
        expect(said, 'the duplicate is not saved').not.toMatch(/saved successfully/i);
        expect((isFlagged && focusOnName) || /already|exist|duplicate/i.test(said),
          'the name is flagged as duplicate with the focus back on it, or the server refuses it').toBe(true);
      }
      await closeWindow(app);
    });

    await test.step('6. Search QA_Cat_1 in the list', async () => {
      await categoryList(app, cat);
      const n = await rowCount(app, cat);
      if (!app.failed) expect(n, `only one ${cat} in the list`).toBe(1);
    });
  } finally {
    await app.cleanup(async () => {
      await closeWindow(app);
      await categoryList(app, cat);
      for (let i = 0; i < 2; i++) {
        await app.click(`xpath=${rowX(cat)}`, { optional: true });
        await app.click(`xpath=${rowX(cat)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Delete ${cat}` });
        await app.click('#btnYes', { optional: true, insideModal: true });
        await app.sleep(2);
      }
      await home(app);
    });
  }
});
