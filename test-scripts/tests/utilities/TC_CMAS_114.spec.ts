// TC_CMAS_114: Link a UQC to a unit from Link Unit UQC   (P2)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: Link Unit UQC = Utilities & Tools > Link Unit UQC, /other/Linkuqc (masters_admin.yaml / inventory.yaml; Modify opens the
//   AddUnit popup in linkuqc mode, Unit/UpdateUqc); Unit master as tests/masters/TC_MSTR_144 (/mstr/unit, Create/F2, Create Unit
//   #txtUnitName max 10, UQC typeahead #addUnit with "<code>-<desc>" options, #btn-Save, Edit/F3 Grideditbtn*, Delete Griddeletetbtn*).
// Company: QA Billing General (sheet). Test data the script makes itself: a NEW unit QU<ddHHmmss> (10 characters; the sheet's
//   QA_Unit_UQC is longer than the field's 10) with no UQC; deleted at the end.
// "UQC = BOX": the UQC code BOX; the screens show it as "BOX-BOX" (code-description), so BOX or BOX-BOX is accepted.
// Selectors of the Link Unit UQC grid (search box, Modify, Update) were never read live: generic list selectors are used.
// Destructive: creates, changes and deletes one unit of its own. Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';
const M = 'ngb-modal-window';
const LIST_SEARCH = 'xpath=//input[(@id="SearchBox" or starts-with(@placeholder,"Search")) and not(@id="controlRoomSearchField") and not(ancestor::ngb-modal-window)]';
const unitRow = (name: string) => `//div[@role="row"][.//div[@col-id][normalize-space()="${name}"]]`;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const BOX = /^BOX(-BOX)?$/;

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
/** The UQC cell of the unit's row in the grid on the page. */
async function uqcOf(app: App, name: string): Promise<string> {
  return app.page.evaluate((n) => {
    const heads: Record<string, string> = {};
    document.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => { heads[h.getAttribute('col-id')!] = ((h as HTMLElement).innerText || '').trim(); });
    for (const r of document.querySelectorAll('[role=row][row-index]')) {
      if (r.closest('ngb-modal-window')) continue;
      const cells = [...r.querySelectorAll('[col-id]')];
      if (!cells.some((c) => ((c as HTMLElement).innerText || '').trim() === n)) continue;
      const u = cells.find((c) => /^UQC$/i.test(heads[c.getAttribute('col-id')!] || ''));
      return u ? ((u as HTMLElement).innerText || '').trim() : '(no UQC column)';
    }
    return '(row not found)';
  }, name);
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

test('Link a UQC to a unit from Link Unit UQC',
  { tag: ['@TC_CMAS_114', '@p2', '@utilities', '@uqc'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_114', createsData: true });
  const page = app.page;
  const unit = unitName('QU');
  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(COMPANY);
      // precondition: the unit exists (Master > Inventory Master > Unit > Create), made now without a UQC
      await openUnitList(app);
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Unit');
      await app.sleep(1.5);
      await app.fill('#txtUnitName', unit, { insideModal: true, note: `Unit Name ${unit}` });
      const said = os.watchToasts(app);
      await app.click('#btn-Save', { insideModal: true, note: 'Save' });
      await app.sleep(3);
      halt(app);
      expect(await said(), `precondition: unit ${unit} saved`).toMatch(/saved successfully/i);
      await closeWindow(app);
    });
    await test.step('2. Open Utilities & Tools > Link Unit UQC', async () => {
      await openLinkUqc(app);
      halt(app);
      expect(page.url().toLowerCase(), 'the Link Unit UQC screen').toContain('/other/linkuqc');
    });
    await test.step('3. Search QA_Unit_UQC and click Modify in the Action column - the Unit popup opens', async () => {
      await search(app, unit);
      await app.click(`xpath=(${unitRow(unit)}//*[self::button or self::a or self::span][contains(@title,"Modify") or normalize-space()="Modify" or starts-with(@id,"Grideditbtn")])[1]`,
        { note: `Modify ${unit}` });
      await app.sleep(2);
      halt(app);
      await expect(page.locator(`${M} #addUnit`).first(), 'the Unit popup opens with its UQC box').toBeVisible();
    });
    await test.step("4. In UQC pick 'BOX'", async () => {
      await app.fill('#addUnit', 'BOX', { insideModal: true, note: 'UQC: type BOX' });
      await app.sleep(1.5);
      await app.click('xpath=(//*[@role="option" or self::li or contains(@class,"dropdown-item")][normalize-space()="BOX-BOX"])[1]', { insideModal: true, note: 'UQC: pick BOX-BOX' });
      await app.sleep(1);
    });
    await test.step('5. Click Update / press F10', async () => {
      await app.press('F10', { note: 'Update (F10)' });
      await app.sleep(3);
      await app.press('Escape', { optional: true, ifText: 'Modify', note: 'close the popup if it stays' });
      await app.sleep(1);
    });
    await test.step('6. Read the row of QA_Unit_UQC', async () => {
      await openLinkUqc(app);
      await search(app, unit);
      halt(app);
      const uqc = await uqcOf(app, unit);
      await app.note(`Link Unit UQC row ${unit}: UQC '${uqc}'`);
      await app.screenshot('TC_CMAS_114_row');
      expect(uqc, 'The row shows UQC = BOX').toMatch(BOX);
    });
    await test.step('7. Open Master > Inventory Master > Unit, edit QA_Unit_UQC and read UQC; Esc', async () => {
      await openUnitList(app);
      await app.fill(LIST_SEARCH, unit, { note: `Search ${unit}` });
      await app.sleep(2.5);
      await app.click(`xpath=${unitRow(unit)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit/F3 ${unit}` });
      await app.waitText('Modify Unit');
      await app.sleep(1.5);
      halt(app);
      expect((await page.locator('#txtUnitName').first().inputValue()).trim(), 'Modify Unit is the test unit').toBe(unit);
      expect((await page.locator('#addUnit').first().inputValue()).trim(), 'Master > Unit shows the same UQC BOX').toMatch(BOX);
      await closeWindow(app);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteUnit(app, unit);
      await os.home(app);
    });
  }
});
