// TC_CMAS_117: Store code over 20 characters or with '#' is refused   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Company: QA GST Billing General (the default QA company; the sheet says QA Billing General, 'any QA test company works').
// Multi Store = Yes is the QA baseline; the spec makes sure of it (the fixture puts any change back).
// Test data the script makes itself: Store Name QA_Store_C_<time> (instead of the fixed QA_Store_C). A store saved in step 8
// is deleted at the end.
// QUESTION: the sheet calls QA_CODE_123456789012 a 21-character code, but it has 20 characters. The step's intent (one
// character over the limit of 20) is kept: the code typed is QA_CODE_1234567890123 (21 characters).
// Selectors: side-menu search 'Store' > 'Master / Inventory Master / Store', Store Name #txtStoreName, Store Code
// #txtStoreCode, F2 / F10 (backend/knowledge/inventory.yaml); list row Edit/Delete (masters/TC_CMAS_090).
// Messages: margbookscoreapi StoreMaster.cs ('Store Code can not contain special character', storecode MaxLength 20).
// Destructive if saved (then deleted again).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

const NAME = '#txtStoreName';
const CODE = '#txtStoreCode';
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

async function storeList(app: App, search?: string): Promise<void> {
  await menu(app, 'Store', 'Master / Inventory Master / Store');
  if (search) {
    await app.fill('input[placeholder="Search here.."]', search, { optional: true, note: `Search ${search}` });
    await app.sleep(2.5);
  }
}

async function closeWindow(app: App): Promise<void> {
  if (await app.page.locator('ngb-modal-window:visible').count()) {
    await app.press('Escape', { note: 'Close the Store window' });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
  }
}

test("Store code over 20 characters or with '#' is refused → Store Create QA_Store_C, code QA#1 → 'Store Code can not contain special character', not saved → 21-character code → kept at most 20 or refused",
  { tag: ['@TC_CMAS_117', '@p3', '@masters', '@store'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_117', createsData: true });
  const name = os.freshName('QA_Store_C');
  const code21 = 'QA_CODE_1234567890123';
  let keptCode = '';
  let saved = false;

  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(os.COMPANY);
      await app.ensureSetting('Multi Store = Yes');
    });

    await test.step('2-3. Open Master > Inventory Master > Store, click Create; Store Name QA_Store_C, Store Code QA#1', async () => {
      await storeList(app);
      await app.press('F2', { note: 'Create' });
      await app.sleep(2);
      await app.fill(NAME, name, { note: `Store Name ${name}` });
      await app.fill(CODE, 'QA#1', { note: 'Store Code QA#1' });
    });

    await test.step('4-5. Press F10 (or click Save); read the message', async () => {
      const t0 = await pageNow(app.page);
      await app.press('F10', { note: 'Save' });
      await app.waitText('Store Code can not contain special character');
      await app.sleep(1.5);
      const said = (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');
      if (!app.failed) expect(said, "with '#' the store is not saved").not.toMatch(/saved successfully/i);
    });

    await test.step('6-7. Change Store Code to a 21-character code (QA_CODE_123456789012); count the characters kept', async () => {
      expect(code21.length, 'the typed code has 21 characters').toBe(21);
      await app.fill(CODE, code21, { note: 'Store Code: 21 characters' });
      keptCode = await app.readValue(CODE, 'keptCode');
      await app.note(`Store Code kept ${keptCode.length} characters`);
    });

    await test.step('8. Press F10 (or click Save)', async () => {
      const t0 = await pageNow(app.page);
      await app.press('F10', { note: 'Save' });
      await app.sleep(4);
      const said = (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');
      saved = /saved successfully/i.test(said);
      await app.note(`F10 with the long code: the app said: ${said || '(nothing)'}`);
      if (!app.failed) expect(keptCode.length <= 20 || !saved, 'Store Code keeps at most 20 characters, or the save is refused').toBe(true);
      await closeWindow(app);
      if (saved) {
        // what was stored: reopen the store and read its code
        await storeList(app, name);
        await app.click(`xpath=${rowX(name)}`);
        await app.click(`xpath=${rowX(name)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${name}` });
        await app.sleep(2.5);
        const stored = await app.readValue(CODE, 'storedCode');
        if (!app.failed) {
          expect(stored.length, 'the stored Store Code has at most 20 characters').toBeLessThanOrEqual(20);
          expect(stored, 'the stored code is the start of the typed one').toBe(code21.slice(0, stored.length));
        }
        await closeWindow(app);
      }
    });
  } finally {
    await app.cleanup(async () => {
      await closeWindow(app);
      await storeList(app, name);
      await app.click(`xpath=${rowX(name)}`, { optional: true });
      await app.click(`xpath=${rowX(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Clean-up: delete ${name} (when saved)` });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(2);
      await home(app);
    });
  }
});
