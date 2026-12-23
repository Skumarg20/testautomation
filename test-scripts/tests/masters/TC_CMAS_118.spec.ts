// TC_CMAS_118: Store name longer than 45 characters is refused   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Company: QA GST Billing General (the default QA company; the sheet says QA Billing General, 'any QA test company works').
// Multi Store = Yes is the QA baseline; the spec makes sure of it (the fixture puts any change back).
// Test data the script makes itself: name 'QA_Store_' + <ddHHmmss> + 29 x 'N' (46 characters; its first 45 are new each
// run). A store saved by step 5 is deleted at the end.
// Selectors: side-menu search 'Store' > 'Master / Inventory Master / Store', Store Name #txtStoreName, F2 / F10
// (backend/knowledge/inventory.yaml); list row Delete (masters/TC_CMAS_090).
// Messages: margbookscoreapi StoreMaster.cs (storename MaxLength 45, required "Store name can't be blank.").
// Destructive if saved (then deleted again).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

const NAME = '#txtStoreName';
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

async function storeList(app: App, search?: string): Promise<void> {
  await menu(app, 'Store', 'Master / Inventory Master / Store');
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
    await app.press('Escape', { note: 'Close the Store window' });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
  }
}

test("Store name longer than 45 characters is refused → Store Create → 46-character name not accepted beyond 45 → F10 → empty name → F10 → 'Store name can't be blank.' or flagged required",
  { tag: ['@TC_CMAS_118', '@p3', '@masters', '@store'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_118', createsData: true });
  const d = new Date();
  const stamp = `${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  const prefix = `QA_Store_${stamp}`;
  const name46 = prefix.padEnd(46, 'N');
  let kept = '';

  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(os.COMPANY);
      await app.ensureSetting('Multi Store = Yes');
    });

    await test.step("2-3. Open Master > Inventory Master > Store, click Create; in Store Name paste 'QA_Store_' + 37 characters (46 total)", async () => {
      await storeList(app);
      await app.press('F2', { note: 'Create' });
      await app.sleep(2);
      expect(name46.length, 'the typed name has 46 characters').toBe(46);
      await app.fill(NAME, name46, { note: 'Store Name: 46 characters' });
    });

    await test.step('4. Count the characters kept', async () => {
      kept = await app.readValue(NAME, 'keptName');
      await app.note(`Store Name kept ${kept.length} characters`);
    });

    await test.step('5. Press F10 (or click Save)', async () => {
      const t0 = await pageNow(app.page);
      await app.press('F10', { note: 'Save' });
      await app.sleep(4);
      const said = (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');
      const saved = /saved successfully/i.test(said);
      await app.note(`F10 with the long name: the app said: ${said || '(nothing)'}`);
      if (!app.failed) expect(kept.length <= 45 || !saved, 'the name is not accepted beyond 45 characters').toBe(true);
    });

    await test.step("6. Clear Store Name and press F10", async () => {
      if (!(await app.page.locator(NAME).first().isVisible().catch(() => false))) {
        // the form closed after a save: open a new one (the step is about an empty name)
        await app.press('F2', { note: 'Create' });
        await app.sleep(2);
      }
      await app.fill(NAME, '', { note: 'Clear Store Name' });
      const t0 = await pageNow(app.page);
      await app.press('F10', { note: 'Save with an empty name' });
      await app.sleep(3);
      const said = (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');
      const isFlagged = await flagged(app, NAME);
      await app.note(`Empty name: flagged=${isFlagged}; the app said: ${said || '(nothing)'}`);
      if (!app.failed) {
        expect(said, 'an empty name is not saved').not.toMatch(/saved successfully/i);
        expect(/store name can't be blank/i.test(said) || isFlagged, "an empty name gives 'Store name can't be blank.' (or the field is flagged required)").toBe(true);
      }
      await closeWindow(app);
      // whatever step 5 may have saved: nothing longer than 45 characters is stored
      await storeList(app, prefix);
      const listed = await namesLike(app, prefix);
      await app.note(`Stores starting with ${prefix}: ${JSON.stringify(listed)}`);
      if (!app.failed) expect(listed.filter((n) => n.length > 45), 'no Store Name over 45 characters in the list').toEqual([]);
    });
  } finally {
    await app.cleanup(async () => {
      await closeWindow(app);
      await storeList(app, prefix);
      for (const n of await namesLike(app, prefix)) {
        const row = `//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[normalize-space()="${n}"]]`;
        await app.click(`xpath=${row}`, { optional: true });
        await app.click(`xpath=${row}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Clean-up: delete ${n}` });
        await app.click('#btnYes', { optional: true, insideModal: true });
        await app.sleep(2);
      }
      await home(app);
    });
  }
});
