// TC_CMAS_115: Delete on Link Unit UQC shows the under-development alert   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: Link Unit UQC = Utilities & Tools > Link Unit UQC, /other/Linkuqc (masters_admin.yaml; code KB simple-masters-b.md#15-2:
//   the Delete handler is commented out and falls to Global.underDevelopment); Unit master as tests/masters/TC_MSTR_144.
// Company: QA Billing General (sheet). Test data the script makes itself: a NEW unit QU<ddHHmmss> (10 characters), so the row
//   "selected" is the test's own - if Delete did delete, no shared or predefined unit is touched. Deleted at the end.
// Selectors of the Link Unit UQC grid (search box, Delete) were never read live: generic list selectors are used.
// Not destructive to shared data (only its own unit). Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';
const M = 'ngb-modal-window';
const LIST_SEARCH = 'xpath=//input[(@id="SearchBox" or starts-with(@placeholder,"Search")) and not(@id="controlRoomSearchField") and not(ancestor::ngb-modal-window)]';
const unitRow = (name: string) => `//div[@role="row"][.//div[@col-id][normalize-space()="${name}"]]`;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

function unitName(prefix: string): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${prefix}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`.slice(0, 10);
}
async function openUnitList(app: App): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Unit', { insideModal: true, note: 'Menu search: Unit' });
  await app.sleep(2);
  await app.click('xpath=//p[normalize-space()="Master / Inventory Master / Unit"]', { insideModal: true, note: 'Master > Inventory Master > Unit' });
  await app.waitText('Unit List');
  await app.sleep(2);
}
async function openLinkUqc(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/mb/utillity-menu');
  await app.waitText('Link Unit UQC');
  await app.click('xpath=(//*[normalize-space(text())="Link Unit UQC"])[1]', { note: 'Link Unit UQC' });
  await app.sleep(4);
}
async function search(app: App, text: string): Promise<void> {
  await app.fill(LIST_SEARCH, text, { note: `Search ${text}` });
  await app.sleep(2.5);
}
async function closeWindow(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc' });
  await app.sleep(1.5);
  await app.click(`${M} #btnYes >> visible=true`, { optional: true, insideModal: true, note: 'Close? Yes (when asked)' });
  await app.sleep(1);
}
async function deleteUnit(app: App, name: string): Promise<void> {
  await openUnitList(app);
  await app.fill(LIST_SEARCH, name, { note: `Search ${name}` });
  await app.sleep(2.5);
  if (!(await app.page.locator(`xpath=${unitRow(name)}`).count())) return;
  await app.click(`xpath=${unitRow(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.waitText('Are you sure you want to delete');
  await app.click(`${M} #btnYes >> visible=true`, { insideModal: true, note: 'Yes' });
  await app.sleep(2.5);
}


test('Delete on Link Unit UQC shows the under-development alert',
  { tag: ['@TC_CMAS_115', '@p3', '@utilities', '@uqc'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_115', createsData: true });
  const page = app.page;
  const unit = unitName('QD');
  let said: () => Promise<string> = async () => '';
  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(COMPANY);
      // test data: a unit of this run, so the selected row is the test's own
      await openUnitList(app);
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Unit');
      await app.sleep(1.5);
      await app.fill('#txtUnitName', unit, { insideModal: true, note: `Unit Name ${unit}` });
      const saved = os.watchToasts(app);
      await app.click('#btn-Save', { insideModal: true, note: 'Save' });
      await app.sleep(3);
      halt(app);
      expect(await saved(), `test unit ${unit} saved`).toMatch(/saved successfully/i);
      await closeWindow(app);
    });
    await test.step('2. Open Utilities & Tools > Link Unit UQC', async () => {
      await openLinkUqc(app);
      halt(app);
      expect(page.url().toLowerCase(), 'the Link Unit UQC screen').toContain('/other/linkuqc');
    });
    await test.step('3. Select any row', async () => {
      await search(app, unit);
      await app.click(`xpath=(${unitRow(unit)}//div[@col-id])[1]`, { note: `Select the row of ${unit}` });
      await app.sleep(1);
    });
    await test.step('4. Click Delete', async () => {
      said = os.watchToasts(app);
      await app.click(`xpath=(${unitRow(unit)}//*[self::button or self::a or self::span][contains(@title,"Delete") or normalize-space()="Delete" or starts-with(@id,"Griddeletetbtn")])[1]`,
        { note: `Delete on ${unit}` });
      await app.sleep(2.5);
    });
    await test.step('5. Read the alert and close it', async () => {
      halt(app);
      const shown = `${await said()} ${(await page.locator(`${M}:visible`).allInnerTexts().catch(() => [])).join(' ')}`;
      await app.note(`alert: ${shown.replace(/\s+/g, ' ').trim()}`);
      await app.screenshot('TC_CMAS_115_alert');
      expect(shown, "an 'under development' alert is shown").toMatch(/under\s*development/i);
      await app.click(`xpath=(//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnNo"])[last()]`,
        { optional: true, insideModal: true, note: 'Close the alert' });
      await app.sleep(1);
    });
    await test.step('6. Look at the row', async () => {
      await openLinkUqc(app);
      await search(app, unit);
      halt(app);
      expect(await page.locator(`xpath=${unitRow(unit)}`).count(), 'nothing is deleted; the row is still there').toBe(1);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteUnit(app, unit);
      await os.home(app);
    });
  }
});
