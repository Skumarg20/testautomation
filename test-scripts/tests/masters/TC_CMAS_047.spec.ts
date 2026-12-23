// TC_CMAS_047: Sale list keyboard keys F2, F3, Del and typing to search   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word). No old script.
// Company: QA GST Pharma Distribution (sheet; its default GST Sale types are in the list). User: the QA login (Admin).
// Test data: none - the existing GST Sale types are only opened and closed; the Del question is answered No.
// Expected texts: KB ledger-and-account-masters.md#4-12 (saletype.component.ts: F2 new, F3 edit, Del delete; the delete
// question ends with 'Sale Type?'). The row used is the first row whose text holds 'GST Sale'; its name is read from the
// row (the cell equal to the name later shown in Sales Type).
// NOT seen live: the edit heading (the sheet asks for "edit mode with its name filled and an Update button", asserted as such).
// Destructive: no (nothing saved, nothing deleted).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as oms from '../../lib/outstandingMoreSteps';

// ------------------------------------------------------------------------------------------------ local steps: Sale / Purchase Type
// Live-verified by masters/TC_CMAS_039 (passed 19-Nov-2026, QA GST Chemist): side menu search 'Sale' -> 'Master /
// Accounts Master / Sale' -> 'Sale Master' list; F2 'Create Sale Master'; #txtSaleType; Local / Central 'Sales';
// Taxability label[for=Taxability1]; #txtigst 18 + Tab fills CGST / SGST 9.00; Save button -> 'Record Saved
// Successfully'; row delete icon Griddeletetbtn* -> 'Are you sure you want to delete' -> #btnYes.

const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const typeRow = (n: string) => `//div[@role="row"][.//div[normalize-space()="${n}"]]`;
const LIST_SEARCH = 'xpath=(//input[not(ancestor::ngb-modal-window)][contains(@placeholder,"Search") or contains(@placeholder,"search") or @id="SearchBox"])[1]';
/** 'Short Name' input of the open Sale Master form (see the QUESTION at the top) */
const SHORT_NAME = 'xpath=(//*[starts-with(normalize-space(text()),"Short Name")]/following::input[1])[1]';

/** Dashboard -> side menu search -> 'Master / Accounts Master / <entry>' -> its list. */
async function typeList(app: App, entry: 'Sale' | 'Purchase'): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', entry, { insideModal: true, note: `Menu search: ${entry}` });
  await app.sleep(2);
  await app.click(`xpath=//p[normalize-space()="Master / Accounts Master / ${entry}"]`, { insideModal: true, note: `Master > Accounts Master > ${entry}` });
  await app.waitText(`${entry} Master`);
  await app.sleep(2);
}

/** Search the open list. */
async function typeSearch(app: App, text: string): Promise<void> {
  await app.fill(LIST_SEARCH, text, { note: `Search ${text}` });
  await app.sleep(2.5);
}

/** Rows of the open list whose text contains `text`. */
async function rowsWith(app: App, text: string): Promise<number> {
  return app.page.locator(`xpath=//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[contains(normalize-space(),"${text}")]]`).count();
}

/** In the open Create Sale Master form: Sales Type and (when given) Short Name. */
async function typeNames(app: App, name: string, shortName?: string): Promise<void> {
  await app.click('#txtSaleType');
  await app.press('Control+a', { target: '#txtSaleType' });
  await app.fill('#txtSaleType', name, { note: `Sales Type ${name}` });
  if (shortName !== undefined) {
    await app.click(SHORT_NAME, { note: 'Short Name' });
    await app.press('Control+a', { target: SHORT_NAME });
    await app.fill(SHORT_NAME, shortName, { note: `Short Name ${shortName}` });
  }
}

/** Local / Central Sales Ledger 'Sales' (the defaults), Taxable, IGST 18 (CGST / SGST 9 follow): the TC_CMAS_039 recipe. */
async function typeLedgers(app: App): Promise<void> {
  await app.assertValue('#txtlocal', 'Sales', { note: 'Local Sales Ledger: Sales' });
  await app.assertValue('#txtcentral', 'Sales', { note: 'Central Sales Ledger: Sales' });
  await app.click('xpath=//label[@for="Taxability1"]', { note: 'Taxability: Taxable' });
  await app.click('#txtigst');
  await app.press('Control+a', { target: '#txtigst' });
  await app.press('1');
  await app.press('8');
  await app.press('Tab', { note: 'IGST 18' });
  await app.sleep(1);
}

/** F10 (the Save / Update button) of the open form; returns the toasts seen (waits up to 8 s for the first one). */
async function saveType(app: App, button: 'Save' | 'Update' = 'Save'): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.click(`xpath=//button[contains(normalize-space(.),"${button}")][not(ancestor::ngb-modal-window)]`, { note: `F10 ${button}` });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(800);
  return toasts();
}

/** Sale list -> F2 -> a Sale Type saved with the proven recipe (precondition data). */
async function createSaleType(app: App, name: string, shortName?: string): Promise<void> {
  await typeList(app, 'Sale');
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Sale Master');
  await app.sleep(1.5);
  await typeNames(app, name, shortName);
  await typeLedgers(app);
  const said = await saveType(app);
  halt(app);
  expect(said, `precondition: Sale Type ${name} is saved`).toMatch(/Record Saved Successfully/i);
}

/** Clean-up: delete every row of the type `name` from the open list type (row delete icon -> Yes). */
async function deleteType(app: App, entry: 'Sale' | 'Purchase', name: string): Promise<void> {
  await typeList(app, entry);
  await typeSearch(app, name);
  for (let i = 0; i < 3 && (await app.page.locator(`xpath=${typeRow(name)}`).count()); i++) {
    await app.click(`xpath=(${typeRow(name)})[1]`, { note: `Row ${name}` });
    await app.click(`xpath=(${typeRow(name)})[1]//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
    await app.waitText('Are you sure you want to delete');
    await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, note: 'Yes' });
    await app.sleep(3);
    await typeSearch(app, name);
  }
}

const COMPANY = 'QA GST Pharma Distribution';
const GST_ROW = 'xpath=(//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[@role="gridcell"][starts-with(normalize-space(),"GST Sale")]])[1]';

test("Sale list keyboard keys F2, F3, Del and typing to search → F2: empty 'Create Sale Master' → F3 on a GST Sale type: its name and an Update button → typing GST on the grid fills the search box and filters → Del asks '... Sale Type?', No keeps the row",
  { tag: ['@TC_CMAS_047', '@p3', '@masters', '@sale-type', '@keyboard'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_047', createsData: false });
  let rowName = '';

  try {
    await test.step('1. Log in as an Admin user (all Master rights) and open the company QA GST Pharma Distribution', async () => {
      await app.useCompany(COMPANY);
    });

    await test.step('2. Open Master > Accounts Master > Sale', async () => {
      await typeList(app, 'Sale');
    });

    await test.step('3. Press F2 and look at the heading; press Esc to return to the list', async () => {
      await app.press('F2', { note: 'F2' });
      await app.waitText('Create Sale Master');
      await app.sleep(1.5);
      const empty = (await app.page.locator('#txtSaleType').first().inputValue().catch(() => '?')).trim();
      halt(app);
      await app.screenshot('TC_CMAS_047_f2');
      expect(empty, "F2 opens 'Create Sale Master' with empty fields (Sales Type empty)").toBe('');
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(1.5);
      await app.click('ngb-modal-window #btnYes >> visible=true', { optional: true, insideModal: true, ifText: 'Are you sure you want to close', note: 'Yes (when asked)' });
      await app.sleep(1.5);
      await app.assertVisible(GST_ROW, { note: 'back on the Sale Master list' });
    });

    await test.step("4. Click a row (e.g. a 'GST Sale' type) to select it and press F3", async () => {
      rowName = ((await app.page.locator(`${GST_ROW}//div[@role="gridcell"][starts-with(normalize-space(),"GST Sale")]`).first().innerText().catch(() => '')) || '').trim();
      await app.note(`Row: ${rowName}`);
      await app.click(`${GST_ROW}//div[@role="gridcell"][starts-with(normalize-space(),"GST Sale")]`, { note: `Select ${rowName}` });
      await app.press('F3', { note: 'F3' });
      await app.sleep(2.5);
    });

    await test.step('5. Look at the heading and the Sales Type field; press Esc to return', async () => {
      const shown = (await app.page.locator('#txtSaleType').first().inputValue().catch(() => '')).trim();
      halt(app);
      await app.screenshot('TC_CMAS_047_f3');
      expect(rowName, 'a GST Sale type was selected').not.toBe('');
      expect(shown, 'F3 opens the selected Sale Type in edit mode with its name filled').toBe(rowName);
      await app.assertVisible('xpath=//button[contains(normalize-space(.),"Update")][not(ancestor::ngb-modal-window)]', { note: 'and an Update button' });
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(1.5);
      await app.click('ngb-modal-window #btnYes >> visible=true', { optional: true, insideModal: true, ifText: 'Are you sure you want to close', note: 'Yes (when asked)' });
      await app.sleep(1.5);
      await app.assertVisible(GST_ROW, { note: 'back on the Sale Master list' });
    });

    await test.step('6. With the grid focused (not the search box) type the letters GST', async () => {
      await app.fill(LIST_SEARCH, '', { note: 'search box empty' });
      await app.click(`${GST_ROW}//div[@role="gridcell"][1]`, { note: 'Focus the grid' });
      for (const k of ['G', 'S', 'T']) await app.press(k, { note: `Type ${k}` });
      await app.sleep(2.5);
    });

    await test.step('7. Look at the search box and the list', async () => {
      const box = (await app.page.locator(LIST_SEARCH).first().inputValue().catch(() => '')).trim();
      const rows = await app.page.evaluate(() => [...document.querySelectorAll('[role=row][row-index]')]
        .filter((r) => !r.closest('ngb-modal-window') && !r.closest('.ag-header'))
        .map((r) => ((r as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean));
      await app.note(`Search box '${box}'; rows: ${rows.join(' || ').slice(0, 400)}`);
      halt(app);
      await app.screenshot('TC_CMAS_047_typed');
      expect(box.toUpperCase(), 'Typed letters go into the search box').toBe('GST');
      expect(rows.length, 'the list shows the matching types').toBeGreaterThan(0);
      expect(rows.filter((r) => !/gst/i.test(r)), 'the list filters to matching types').toEqual([]);
    });

    await test.step('8. Select a row and press Del, then click No on the confirmation', async () => {
      await app.click(`${GST_ROW}//div[@role="gridcell"][starts-with(normalize-space(),"GST Sale")]`, { note: `Select ${rowName}` });
      await app.press('Delete', { note: 'Del' });
      await app.waitText('Are you sure you want to delete');
      const q = (await oms.windowsText(app)).replace(/\s+/g, ' ').trim();
      await app.note(`Question: ${q}`);
      await app.click('ngb-modal-window #btnNo >> visible=true', { insideModal: true, note: 'No' });
      await app.sleep(2);
      await noDelete(app);
      halt(app);
      await app.screenshot('TC_CMAS_047');
      expect(q, "Del shows the confirmation ending 'Sale Type?'").toMatch(/Sale Type\s*\?/i);
      await app.assertVisible(`xpath=//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[normalize-space()="${rowName}"]]`, { note: 'No keeps the row' });
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await noDelete(app);   // never let os.home answer Yes to a delete question on the company's own Sale types
      await os.home(app);
    });
  }
});
/** SAFETY: while a delete question is open, answer No (Esc when No cannot be clicked). The Sale types of this case
 *  are the company's own: os.home would answer Yes to any open confirmation. */
async function noDelete(app: App): Promise<void> {
  for (let i = 0; i < 3; i++) {
    const open = /delete/i.test(await oms.windowsText(app));
    if (!open) return;
    const no = app.page.locator('ngb-modal-window #btnNo >> visible=true').first();
    if (!(await no.click({ timeout: 2000 }).then(() => true, () => false))) await app.page.keyboard.press('Escape');
    await app.page.waitForTimeout(1200);
  }
  if (/delete/i.test(await oms.windowsText(app))) throw new Error('A delete question is still open: stopped before going home (it must never be answered Yes)');
}
