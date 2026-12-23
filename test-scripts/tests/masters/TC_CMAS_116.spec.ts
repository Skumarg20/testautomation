// TC_CMAS_116: Store name with a special character is refused   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Company: QA GST Billing General (the default QA company; the sheet says QA Billing General, 'any QA test company works').
// Multi Store = Yes is the QA baseline; the spec makes sure of it (the fixture puts any change back).
// Test data: the name QA#Store<ddHHmmss> (the sheet's QA#Store with this run's time, so a row left by an earlier run cannot
// hide the result). Nothing may be saved; the clean-up deletes it if it was.
// Selectors: side-menu search 'Store' > 'Master / Inventory Master / Store', Store Name #txtStoreName, F2 / F10
// (backend/knowledge/inventory.yaml); list row Delete (masters/TC_CMAS_090).
// Message: margbookscoreapi StoreMaster.cs:41 'Store Name can not contain special character'.
// Not destructive (nothing saved).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const NAME = '#txtStoreName';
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

test("Store name with a special character is refused → Store Create 'QA#Store' → F10 → 'Store Name can not contain special character' → not saved, not in the list",
  { tag: ['@TC_CMAS_116', '@p3', '@masters', '@store'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_116', createsData: false });
  const name = os.freshName('QA#Store').replace('#Store_', '#Store');

  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(os.COMPANY);
      await app.ensureSetting('Multi Store = Yes');
    });

    await test.step('2-3. Open Master > Inventory Master > Store, click Create; Store Name: QA#Store', async () => {
      await storeList(app);
      await app.press('F2', { note: 'Create' });
      await app.sleep(2);
      await app.fill(NAME, name, { note: `Store Name ${name}` });
    });

    await test.step('4-5. Press F10 (or click Save); read the message', async () => {
      await app.press('F10', { note: 'Save' });
      await app.waitText('Store Name can not contain special character');
      await app.sleep(1.5);
      await closeWindow(app);
      await storeList(app, name);
      const n = await app.page.locator(`xpath=${rowX(name)}`).count();
      if (!app.failed) expect(n, `not saved: ${name} is not in the list`).toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await closeWindow(app);
      await storeList(app, name);
      await app.click(`xpath=${rowX(name)}`, { optional: true });
      await app.click(`xpath=${rowX(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Clean-up: delete ${name} (only if it was saved)` });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(2);
      await home(app);
    });
  }
});
