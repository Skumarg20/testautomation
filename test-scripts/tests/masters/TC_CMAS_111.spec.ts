// TC_CMAS_111: Manufacturer name is limited to 40 characters and address lines to 45   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Company: QA GST Billing General (the default QA company; the sheet says QA Billing General, 'any QA test company works').
// Manufacturer Required = Yes is set (No in the baseline; the fixture puts it back).
// Test data the script makes itself: name 'QA_MFR_' + <ddHHmmss> + 30 x 'N' (45 characters; its first 40 are new each run)
// and a 50-character address line 1. The saved manufacturer is deleted at the end.
// Selectors: side-menu search > 'Master / Inventory Master / Manufacturer', M.F.R. Name #txtName, F2 / F10
// (backend/knowledge/inventory.yaml); list row Edit/Delete (masters/TC_CMAS_090).
// TODO live: the Address box has no known id (KB: address1..3 maxLength 45); found by its label 'Address' in the same form as
// #txtName; 'More Option' is ticked only when it is not shown without it.
// Destructive: saves one manufacturer, deleted again.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const NAME = '#txtName';
const ADDR = 'xpath=(//*[@id="txtName"]/ancestor::*[.//*[starts-with(normalize-space(text()),"Address")]][1]//*[not(self::script)][starts-with(normalize-space(text()),"Address")]/following::*[self::input or self::textarea][1])[1]';
const MORE = 'xpath=(//*[@id="txtName"]/ancestor::*[.//*[contains(normalize-space(text()),"More Option")]][1]//*[contains(normalize-space(text()),"More Option")])[1]';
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

async function mfrList(app: App, search?: string): Promise<void> {
  await menu(app, 'Manufacturer', 'Master / Inventory Master / Manufacturer');
  if (search) {
    await app.fill('input[placeholder="Search here.."]', search, { optional: true, note: `Search ${search}` });
    await app.sleep(2.5);
  }
}

async function showAddress(app: App): Promise<void> {
  if (!(await app.page.locator(ADDR).first().isVisible().catch(() => false))) {
    await app.click(MORE, { note: 'More Option (shows the address boxes)' });
    await app.sleep(1.5);
  }
}

async function closeWindow(app: App): Promise<void> {
  if (await app.page.locator('ngb-modal-window:visible').count()) {
    await app.press('Escape', { note: 'Close the Manufacturer window' });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
  }
}

test('Manufacturer name is limited to 40 characters and address lines to 45 → Manufacturer Create → 45-character name keeps 40 → 50-character address keeps 45 → F10 → reopened shows the 40 / 45 character versions',
  { tag: ['@TC_CMAS_111', '@p3', '@masters', '@manufacturer'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_111', createsData: true });
  const d = new Date();
  const stamp = `${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  const name45 = `QA_MFR_${stamp}`.padEnd(45, 'N');
  const addr50 = 'QA Test Address Line One '.padEnd(50, 'X');
  const name40 = name45.slice(0, 40);
  const addr45 = addr50.slice(0, 45);

  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting('Manufacturer Required = Yes');
    });

    await test.step("2-3. Open Master > Inventory Master > Manufacturer, click Create; in M.F.R. Name paste 'QA_MFR_' + 38 characters (45 total)", async () => {
      await mfrList(app);
      await app.press('F2', { note: 'Create' });
      await app.sleep(2);
      expect(name45.length, 'the typed name has 45 characters').toBe(45);
      await app.fill(NAME, name45, { note: 'M.F.R. Name: 45 characters' });
    });

    await test.step('4. Count the characters kept', async () => {
      const kept = await app.readValue(NAME, 'keptName');
      if (!app.failed) expect(kept, 'M.F.R. Name stops at 40 characters').toBe(name40);
    });

    await test.step('5-6. In Address line 1 paste 50 characters; count the characters kept', async () => {
      await showAddress(app);
      expect(addr50.length, 'the typed address has 50 characters').toBe(50);
      await app.fill(ADDR, addr50, { note: 'Address line 1: 50 characters' });
      const kept = await app.page.locator(ADDR).first().inputValue().catch(() => '');
      await app.note(`Address line 1 kept ${kept.length} characters`);
      if (!app.failed) expect(kept, 'the address line stops at 45 characters').toBe(addr45);
    });

    await test.step('7. Press F10 (or click Save)', async () => {
      await app.press('F10', { note: 'Save' });
      await app.waitText('Record Saved Successfully');
      await app.sleep(2);
      await closeWindow(app);
    });

    await test.step('8. Reopen and read name and address', async () => {
      await mfrList(app, name40);
      await app.click(`xpath=${rowX(name40)}`, { note: 'the saved manufacturer (40-character name)' });
      await app.click(`xpath=${rowX(name40)}//button[starts-with(@id,"Grideditbtn")]`, { note: 'Edit' });
      await app.sleep(2.5);
      await app.assertValue(NAME, name40, { note: 'saved name is the 40-character version' });
      await showAddress(app);
      const addr = await app.page.locator(ADDR).first().inputValue().catch(() => '');
      if (!app.failed) expect(addr, 'saved address line 1 is the 45-character version').toBe(addr45);
      await closeWindow(app);
    });
  } finally {
    await app.cleanup(async () => {
      await closeWindow(app);
      await mfrList(app, name40);
      await app.click(`xpath=${rowX(name40)}`, { optional: true });
      await app.click(`xpath=${rowX(name40)}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, note: `Clean-up: delete ${name40}` });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(2);
      await home(app);
    });
  }
});
