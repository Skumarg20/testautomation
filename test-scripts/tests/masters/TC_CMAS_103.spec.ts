// TC_CMAS_103: Create, edit and delete an unused Salt   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Company: QA Chemist (the sheet: 'QA Chemist is also suitable'): Salt Master = Yes is its QA baseline; the spec still sets
// Salt Master = Yes (the fixture puts any change back).
// Test data the script makes itself: a NEW salt QA_Salt_103_<time> (instead of the fixed QA_Salt_1), renamed to
// QA_Salt_103_<time>b; the case deletes it itself (step 7), the clean-up removes whatever is left.
// Selectors: side-menu search 'Salt' > 'Master / Inventory Master / Salt' (path from backend/knowledge/inventory.yaml), Salt
// Name #txtSaltName (same source), F2 / F10, list row Edit/Delete buttons Grideditbtn*/Griddeletetbtn* and 'Are you sure you
// want to delete' (masters/TC_CMAS_090, 124).
// Destructive: creates, renames and deletes one salt.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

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
  if (search) await searchList(app, search);
}

async function searchList(app: App, text: string): Promise<void> {
  await app.fill('input[placeholder="Search here.."]', text, { optional: true, note: `Search ${text}` });
  await app.sleep(2.5);
}

async function closeWindow(app: App): Promise<void> {
  if (await app.page.locator('ngb-modal-window:visible').count()) {
    await app.press('Escape', { note: 'Close the Salt window' });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
  }
}

test('Create, edit and delete an unused Salt → Salt Create QA_Salt_103 → listed → Edit rename to QA_Salt_103b → listed instead → Delete Yes → gone',
  { tag: ['@TC_CMAS_103', '@p2', '@masters', '@salt'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_103', createsData: true });
  const salt = os.freshName('QA_Salt_103');
  const renamed = `${salt}b`;

  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(COMPANY);   // QA Chemist: see the note at the top
      await app.setSetting('Salt Master = Yes');
    });

    await test.step('2-4. Open Master > Inventory Master > Salt, click Create; type Salt Name QA_Salt_1; press F10 (or click Save)', async () => {
      await saltList(app);
      await app.press('F2', { note: 'Create' });
      await app.sleep(2);
      await app.fill(NAME, salt, { note: `Salt Name ${salt}` });
      await app.press('F10', { note: 'Save' });
      await app.waitText('Successfully');
      await app.sleep(2);
      await closeWindow(app);
      await saltList(app, salt);
      await app.assertVisible(`xpath=${rowX(salt)}`, { note: `After save ${salt} is listed` });
    });

    await test.step('5-6. Search QA_Salt_1, click Edit; rename to QA_Salt_1b, press F10 / Update', async () => {
      await app.click(`xpath=${rowX(salt)}`);
      await app.click(`xpath=${rowX(salt)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${salt}` });
      await app.sleep(2.5);
      await app.assertValue(NAME, salt, { note: 'the salt is open for editing' });
      await app.fill(NAME, renamed, { note: `Rename to ${renamed}` });
      await app.press('F10', { note: 'Update' });
      await app.waitText('Successfully');
      await app.sleep(2);
      await closeWindow(app);
      await saltList(app, salt);
      await app.assertVisible(`xpath=${rowX(renamed)}`, { note: `After update the list shows ${renamed}` });
      await app.assertNotVisible(`xpath=${rowX(salt)}`, { note: `... instead of ${salt}` });
    });

    await test.step('7. Search QA_Salt_1b, click Delete, click Yes', async () => {
      await searchList(app, renamed);
      await app.click(`xpath=${rowX(renamed)}`);
      await app.click(`xpath=${rowX(renamed)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${renamed}` });
      await app.waitText('Are you sure you want to delete');
      await app.click('#btnYes', { insideModal: true, note: 'Yes' });
      await app.sleep(3);
    });

    await test.step('8. Search QA_Salt_1b again', async () => {
      await saltList(app, renamed);
      await app.assertNotVisible(`xpath=${rowX(renamed)}`, { note: `After delete ${renamed} is gone` });
      const n = await app.page.locator(`xpath=${rowX(renamed)}`).count();
      if (!app.failed) expect(n, `no ${renamed} row in the Salt list`).toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await closeWindow(app);
      for (const s of [renamed, salt]) {
        await saltList(app, s);
        await app.click(`xpath=${rowX(s)}`, { optional: true });
        await app.click(`xpath=${rowX(s)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Clean-up: delete ${s}` });
        await app.click('#btnYes', { optional: true, insideModal: true });
        await app.sleep(2);
      }
      await home(app);
    });
  }
});
