// TC_CMAS_098: Category name over 40 or code over 9 characters is refused or cut   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; 28-Dec-2026 code part made conditional (no Code box). Live status: artifacts/tracker_2026-12-28/STATUS.md.
// Company: QA Grocery instead of the sheet's QA Billing General ('any QA test company works'): Category Master = Yes is its
// QA baseline (masters/TC_CMAS_101); the precondition is still set (the fixture puts any change back).
// Test data the script makes itself: a 41-character name 'QA_Cat_' + <ddHHmmss> + 26 x 'N' (so its first 40 characters are
// new each run) and the code QACODE1234 (10 characters). A category saved by the case is deleted at the end.
// Selectors: side-menu search, Category #txtCategoryName, F2 / F10, list row Edit/Delete (masters/TC_CMAS_090, 101).
// CODE RULE NOT CHECKABLE: the Category Create window has NO Code box (live 28-Dec-2026, QA Grocery: Name*, then two 'De...'
// boxes; tracker row 506, Priyanka Dixit 28-12-2026: "Code column not existing in category"). The KB's code StringLength 9 is
// a server-model rule with no field on the screen, so only the NAME rule (40 characters) is checked; the spec reads the
// window's labels and checks the code rule only if a Code box ever appears.
// The sheet allows either outcome ("keeps at most 40, or the save is refused"); the spec checks what the app did and
// that nothing longer than 40 is stored.
// Destructive if saved (then deleted again).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import { getToasts, pageNow } from '../../lib/safety';

const COMPANY = 'QA Grocery';
const NAME = '#txtCategoryName';
// the 'Code' box of the same form as the name box (the nearest block around #txtCategoryName that has a 'Code' label)
const CODE = 'xpath=(//*[@id="txtCategoryName"]/ancestor::*[.//*[contains(normalize-space(text()),"Code")]][1]//*[not(self::script)][contains(normalize-space(text()),"Code")]/following::input[1])[1]';
const rowX = (name: string) => `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[normalize-space()="${name}"]]`;
const pad = (n: number) => String(n).padStart(2, '0');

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

/** Names of the list rows (outside any window) that start with `prefix`. */
async function namesLike(app: App, prefix: string): Promise<string[]> {
  return app.page.evaluate((p) => [...new Set([...document.querySelectorAll('[role=row] [col-id]')]
    .filter((c) => !c.closest('ngb-modal-window'))
    .map((c) => ((c as HTMLElement).innerText || '').trim()).filter((t) => t.startsWith(p)))], prefix).catch(() => [] as string[]);
}

test('Category name over 40 or code over 9 characters is refused or cut → Category Create → 41-character name, 10-character code → kept at most 40 / 9 or the save is refused → nothing longer stored',
  { tag: ['@TC_CMAS_098', '@p3', '@masters', '@category'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_098', createsData: true });
  const d = new Date();
  const stamp = `${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  const name41 = `QA_Cat_${stamp}`.padEnd(41, 'N');
  const code10 = 'QACODE1234';
  const prefix = `QA_Cat_${stamp}`;
  let keptName = '';
  let keptCode = '';
  let saved = false;
  let hasCode = false;

  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(COMPANY);   // QA Grocery: see the note at the top
      await app.ensureSetting('Category Master = Yes');
    });

    await test.step("2-3. Open Master > Inventory Master > Category, click Create; in Category Name paste 'QA_Cat_' followed by 34 more characters (41 total)", async () => {
      await categoryList(app);
      await app.press('F2', { note: 'Create' });
      await app.sleep(2);
      expect(name41.length, 'the typed name has 41 characters').toBe(41);
      await app.fill(NAME, name41, { note: 'Category Name: 41 characters' });
    });

    await test.step('4. Count the characters kept in the field', async () => {
      keptName = await app.readValue(NAME, 'keptName');
      await app.note(`Category Name kept ${keptName.length} characters`);
    });

    await test.step('5-6. In Code type 10 characters, e.g. QACODE1234; count the characters kept (only when the window has a Code box)', async () => {
      const labels = await app.page.evaluate(() => [...document.querySelectorAll('ngb-modal-window label, ngb-modal-window .col-form-label')]
        .filter((l) => (l as HTMLElement).getClientRects().length).map((l) => ((l as HTMLElement).innerText || '').trim()).filter(Boolean)).catch(() => [] as string[]);
      hasCode = labels.some((l) => /^code\b/i.test(l) || /\bcode\s*\*?$/i.test(l));
      await app.note(`Create Category labels: ${JSON.stringify(labels)}; Code box: ${hasCode ? 'yes' : 'NO (only the name rule can be checked)'}`);
      if (!hasCode) return;
      await app.fill(CODE, code10, { note: 'Code: 10 characters' });
      keptCode = await app.readValue(CODE, 'keptCode');
      await app.note(`Code kept ${keptCode.length} characters`);
    });

    await test.step('7. Press F10 (or click Save)', async () => {
      const t0 = await pageNow(app.page);
      await app.press('F10', { note: 'Save' });
      await app.sleep(4);
      const said = (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');
      saved = /saved successfully/i.test(said);
      await app.note(`After F10 the app said: ${said || '(nothing)'}`);
      if (!app.failed) {
        expect(keptName.length <= 40 || !saved, 'Category Name keeps at most 40 characters, or the save is refused').toBe(true);
        expect(keptCode.length <= 9 || !saved, 'Code keeps at most 9 characters, or the save is refused').toBe(true);
      }
      if (await app.page.locator('ngb-modal-window:visible').count()) {
        await app.press('Escape', { note: 'Close the Create window' });
        await app.click('#btnYes', { optional: true, insideModal: true });
        await app.sleep(1.5);
      }
    });

    await test.step('8. If saved, reopen the category and read name and code', async () => {
      await categoryList(app, prefix);
      const listed = await namesLike(app, prefix);
      await app.note(`Categories starting with ${prefix}: ${JSON.stringify(listed)}`);
      if (!app.failed) {
        expect(listed.filter((n) => n.length > 40), 'nothing longer than 40 characters is stored as a Category Name').toEqual([]);
        if (!saved) expect(listed, 'the save was refused: no such category in the list').toEqual([]);
      }
      if (saved && listed.length) {
        const row = rowX(listed[0]);
        await app.click(`xpath=${row}`);
        await app.click(`xpath=${row}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${listed[0]}` });
        await app.sleep(2.5);
        const name = await app.readValue(NAME, 'storedName');
        const code = hasCode ? await app.readValue(CODE, 'storedCode') : '';
        if (!app.failed) {
          expect(name.length, 'stored Category Name is at most 40 characters').toBeLessThanOrEqual(40);
          expect(name, 'stored name is the start of the typed one').toBe(name41.slice(0, name.length));
          if (hasCode) {
            expect(code.length, 'stored Code is at most 9 characters').toBeLessThanOrEqual(9);
            expect(code, 'stored code is the start of the typed one').toBe(code10.slice(0, code.length));
          }
        }
        await app.press('Escape');
        await app.click('#btnYes', { optional: true, insideModal: true });
        await app.sleep(1.5);
      }
    });
  } finally {
    await app.cleanup(async () => {
      // whatever was saved under this run's prefix goes (also when the save was not seen in a message)
      await categoryList(app, prefix);
      for (const n of await namesLike(app, prefix)) {
        await app.click(`xpath=${rowX(n)}`, { optional: true });
        await app.click(`xpath=${rowX(n)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Delete ${n}` });
        await app.click('#btnYes', { optional: true, insideModal: true });
        await app.sleep(2);
      }
      await home(app);
    });
  }
});
