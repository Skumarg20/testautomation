// TC_CMAS_105: Duplicate Salt name is refused   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Company: QA Chemist instead of the sheet's QA Billing General ('any QA test company works'): Salt Master = Yes is its QA
// baseline; the spec still makes sure of it (the fixture puts any change back).
// Test data the script makes itself: the precondition salt (sheet: QA_Salt_1) is a NEW salt QA_Salt_105_<time>, saved first;
// the case then tries to save the same name again. Deleted at the end.
// Selectors: side-menu search > 'Master / Inventory Master / Salt', #txtSaltName (backend/knowledge/inventory.yaml), list row
// Delete (masters/TC_CMAS_090, 124).
// QUESTION: the duplicate message text is not known (sheet: UNVERIFIED; KB: checkDuplicateSalt sets an isDuplicate error on
// the name box). The spec asserts the box is flagged with the focus back on it, and that the save is refused.
// Destructive: creates one salt, deleted again.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

const COMPANY = 'QA Chemist';
const NAME = '#txtSaltName';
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

async function saltList(app: App, search?: string): Promise<void> {
  await menu(app, 'Salt', 'Master / Inventory Master / Salt');
  if (search) {
    await app.fill('input[placeholder="Search here.."]', search, { optional: true, note: `Search ${search}` });
    await app.sleep(2.5);
  }
}

async function closeWindow(app: App): Promise<void> {
  if (await app.page.locator('ngb-modal-window:visible').count()) {
    await app.press('Escape', { note: 'Close the Salt window' });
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

test('Duplicate Salt name is refused → Salt QA_Salt_105 saved → Create again with the same name → Tab → name flagged duplicate, focus back on it → F10 refused → only one in the list',
  { tag: ['@TC_CMAS_105', '@p2', '@masters', '@salt'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_105', createsData: true });
  const salt = os.freshName('QA_Salt_105');

  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(COMPANY);   // QA Chemist: see the note at the top
      await app.ensureSetting('Salt Master = Yes');
      // precondition data: the salt that already exists
      await saltList(app);
      await app.press('F2', { note: 'Create (precondition salt)' });
      await app.sleep(2);
      await app.fill(NAME, salt, { note: `Salt Name ${salt}` });
      await app.press('F10', { note: 'Save' });
      await app.waitText('Successfully');
      await app.sleep(2);
      await closeWindow(app);
    });

    await test.step('2-3. Open Master > Inventory Master > Salt, click Create; type Salt Name QA_Salt_1', async () => {
      await saltList(app);
      await app.press('F2', { note: 'Create' });
      await app.sleep(2);
      await app.fill(NAME, salt, { note: `Salt Name ${salt} (again)` });
    });

    let t0 = 0;
    await test.step('4. Press Tab', async () => {
      t0 = await pageNow(app.page);
      await app.press('Tab', { target: NAME });
      await app.sleep(2);
      const isFlagged = await flagged(app, NAME);
      const focusOnName = await app.page.evaluate(() => document.activeElement?.id === 'txtSaltName').catch(() => false);
      await app.note(`After Tab: name flagged=${isFlagged}, focus on name=${focusOnName}`);
      if (!app.failed) {
        expect(isFlagged, 'the name field is flagged as duplicate').toBe(true);
        expect(focusOnName, 'the focus returns to the name field').toBe(true);
      }
    });

    await test.step('5. Press F10 (or click Save)', async () => {
      await app.press('F10', { note: 'Save the duplicate' });
      await app.sleep(4);
      const said = (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');
      await app.note(`F10 on the duplicate: the app said: ${said || '(nothing)'}`);
      if (!app.failed) expect(said, 'save refused').not.toMatch(/saved successfully/i);
      await closeWindow(app);
    });

    await test.step('6. Search QA_Salt_1', async () => {
      await saltList(app, salt);
      const n = await rowCount(app, salt);
      if (!app.failed) expect(n, `only one ${salt} in the list`).toBe(1);
    });
  } finally {
    await app.cleanup(async () => {
      await closeWindow(app);
      await saltList(app, salt);
      for (let i = 0; i < 2; i++) {
        await app.click(`xpath=${rowX(salt)}`, { optional: true });
        await app.click(`xpath=${rowX(salt)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Clean-up: delete ${salt}` });
        await app.click('#btnYes', { optional: true, insideModal: true });
        await app.sleep(2);
      }
      await home(app);
    });
  }
});
