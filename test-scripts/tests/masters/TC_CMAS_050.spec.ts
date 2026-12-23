// TC_CMAS_050: Cost Centre Management setting shows or hides the Cost Centre menu per company   (P2)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Companies: the sheet's "QA Billing General" -> QA GST Billing General (os.COMPANY); the second company QA Grocery (sheet).
// Setting: Control Room 'Cost Centre Management' (select#ddl411) in QA GST Billing General only = Yes, then No; the fixture
// puts the original value back at the end (sheet step 8). The test ends in QA GST Billing General on purpose: the fixture
// puts settings back in the company that is open at the end.
// QA Grocery is only looked at, never changed. Its Cost Centre Management is No on the crawled company
// (config/control_room.json); if it is Yes there, the "not for QA Grocery" check fails - that is the honest outcome.
// Menu: KB master.md#costcentre-2 (Master > Accounts Master > Cost Centre > Cost Centre Group / Cost Centre Master),
// looked up with the side-menu search 'Cost Centre' (the way TC_CMAS_039 / TC_CMAS_124 open masters, live).
// NOT seen live: the Cost Centre menu entries and their pages.
// Test data: none.
// Destructive: no data; one setting is changed and put back by the fixture.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

// ------------------------------------------------------------------------------------------------ local steps: Cost Centre
// NOT seen live: the Cost Centre Group list and form. Menu paths from the KB (newmarg-webangular20 master.md#costcentre-2:
// Master > Accounts Master > Cost Centre > Cost Centre Group / Cost Centre Master), opened with the side-menu search as
// the other masters (TC_CMAS_039 / TC_CMAS_124, live). Form fields (CC spec CC-FR-004/005: Group Name required, Under
// Group default 'Primary (no parent)', Description, Status Active; F10 Save / F9 Clear / Esc Close) are found by their labels.

const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const ccRow = (n: string) => `//div[@role="row"][.//div[@role="gridcell"][normalize-space()="${n}"]]`;
const CC_MENU = (page: string) => `Master / Accounts Master / Cost Centre / ${page}`;
const GROUP_NAME = 'xpath=((//*[@id="name"] | //*[starts-with(normalize-space(text()),"Group Name")]/following::input[1]))[1]';
const DESCRIPTION = 'xpath=(//*[starts-with(normalize-space(text()),"Description")]/following::*[self::input or self::textarea][1])[1]';
const CC_SEARCH = 'xpath=(//input[not(ancestor::ngb-modal-window)][contains(@placeholder,"Search") or contains(@placeholder,"search") or @id="SearchBox"])[1]';

/** Dashboard -> side menu search 'Cost Centre' -> the menu entry `page` -> its page. */
async function ccPage(app: App, page: 'Cost Centre Group' | 'Cost Centre Master'): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Cost Centre', { insideModal: true, note: 'Menu search: Cost Centre' });
  await app.sleep(2);
  await app.click(`xpath=//p[normalize-space()="${CC_MENU(page)}"]`, { insideModal: true, note: CC_MENU(page) });
  await app.waitText(page);
  await app.sleep(2);
}

/** Is the menu entry `page` offered by the side-menu search 'Cost Centre'? (the search is left open) */
async function ccMenuShown(app: App, page: 'Cost Centre Group' | 'Cost Centre Master'): Promise<boolean> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Cost Centre', { insideModal: true, note: 'Menu search: Cost Centre' });
  await app.sleep(2);
  return (await app.page.locator(`xpath=//p[normalize-space()="${CC_MENU(page)}"] >> visible=true`).count()) > 0;
}

/** F10 on the open group form; returns the toasts seen (waits up to 8 s for the first one). */
async function ccF10(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 Save' });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(800);
  return toasts();
}

/** Close the open group form (Esc; 'close?' Yes when asked). */
async function ccClose(app: App): Promise<void> {
  await app.press('Escape', { optional: true, note: 'Esc (Close)' });
  await app.sleep(1.5);
  await app.click('ngb-modal-window #btnYes >> visible=true', { optional: true, insideModal: true, ifText: 'Are you sure you want to close', note: 'Yes (when asked)' });
  await app.sleep(1.5);
}

/** Search the open list. */
async function ccSearch(app: App, text: string): Promise<void> {
  await app.fill(CC_SEARCH, text, { optional: true, note: `Search ${text}` });
  await app.sleep(2.5);
}

/** Group list -> F2 -> Group Name (and Under Group) -> F10 -> saved (precondition data). */
async function ccCreateGroup(app: App, name: string, under?: string): Promise<void> {
  await ccPage(app, 'Cost Centre Group');
  await app.press('F2', { note: 'Create/F2' });
  await app.sleep(2);
  await app.fill(GROUP_NAME, name, { note: `Group Name ${name}` });
  if (under) await pickUnder(app, under);
  const said = await ccF10(app);
  halt(app);
  expect(said, `precondition: Cost Centre Group ${name} is saved`).toMatch(/saved successfully/i);
  await ccClose(app);
}

/** The Under Group control of the open form: a <select>, or a type-ahead input. */
async function underControl(app: App): Promise<{ sel: string; isSelect: boolean }> {
  const sel = 'xpath=(//*[starts-with(normalize-space(text()),"Under Group")]/following::*[self::select or self::input][1])[1]';
  const isSelect = await app.page.locator(sel).first().evaluate((e) => e.tagName === 'SELECT').catch(() => false);
  return { sel, isSelect };
}

/** Every option the Under Group control offers (its list is opened and closed again). */
async function underOptions(app: App): Promise<string[]> {
  const { sel, isSelect } = await underControl(app);
  if (isSelect) {
    return app.page.locator(sel).first().evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim()).filter(Boolean));
  }
  await app.click(sel, { note: 'Open the Under Group list' });
  await app.press('Control+a', { target: sel });
  await app.press('Backspace', { target: sel });
  await app.sleep(2);
  const opts = await app.page.evaluate(() => [...document.querySelectorAll('[role=option], ngb-typeahead-window button, .dropdown-item, .ng-option, li.list-group-item')]
    .filter((e) => (e as HTMLElement).getClientRects().length)
    .map((e) => ((e as HTMLElement).innerText || '').trim()).filter(Boolean));
  await app.press('Escape', { target: sel, note: 'Close the list' });
  await app.sleep(1);
  return opts;
}

/** Choose `name` in Under Group. */
async function pickUnder(app: App, name: string): Promise<void> {
  const { sel, isSelect } = await underControl(app);
  if (isSelect) {
    await app.select(sel, name, { note: `Under Group ${name}` });
    return;
  }
  await app.click(sel, { note: 'Under Group' });
  await app.fill(sel, name, { note: `Under Group ${name}` });
  await app.sleep(2);
  await app.click(`xpath=(//*[self::li or self::button or self::a or @role="option"][normalize-space()="${name}"])[1]`, { note: `Under Group ${name}` });
}

/** Cells of the list row `name`, by their header text. */
async function ccRowCells(app: App, name: string): Promise<Record<string, string>> {
  return app.page.evaluate((n) => {
    const out: Record<string, string> = {};
    const heads = [...document.querySelectorAll('.ag-header-cell[col-id]')].filter((h) => !h.closest('ngb-modal-window')) as HTMLElement[];
    const row = [...document.querySelectorAll('[role=row][row-index]')].find((r) => !r.closest('ngb-modal-window')
      && [...r.querySelectorAll('[role=gridcell]')].some((c) => ((c as HTMLElement).innerText || '').trim() === n));
    if (!row) return out;
    for (const h of heads) {
      const id = h.getAttribute('col-id');
      const c = row.querySelector(`[col-id="${id}"]`) as HTMLElement | null;
      out[(h.innerText || id || '').trim()] = (c?.innerText || '').trim();
    }
    return out;
  }, name);
}

/** Clean-up: delete the group when it is listed (row Delete icon, or Del -> Yes). */
async function ccDeleteGroup(app: App, name: string): Promise<void> {
  await ccPage(app, 'Cost Centre Group');
  await ccSearch(app, name);
  if (!(await app.page.locator(`xpath=${ccRow(name)}`).count())) return;
  await app.click(`xpath=(${ccRow(name)}//div[@role="gridcell"][normalize-space()="${name}"])[1]`, { note: `Row ${name}` });
  const icon = `xpath=(${ccRow(name)})[1]//button[starts-with(@id,"Griddeletetbtn")]`;
  if (await app.page.locator(icon).count()) await app.click(icon, { note: `Delete ${name}` });
  else await app.press('Delete', { note: `Del ${name}` });
  await app.sleep(1.5);
  await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, note: 'Yes' });
  await app.sleep(3);
}

const GROCERY = 'QA Grocery';

test('Cost Centre Management setting shows or hides the Cost Centre menu per company → Yes: Master > Accounts Master > Cost Centre > Cost Centre Group / Cost Centre Master, both open → QA Grocery: no Cost Centre → No, reload: entries absent',
  { tag: ['@TC_CMAS_050', '@p2', '@masters', '@cost-centre', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_050', createsData: false });

  try {
    await test.step('1. Log in as an Admin user (all Master rights) and open the company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);
    });

    await test.step("2-3. Open Control Room (Settings) and type 'Cost Centre' in its search box; Set Cost Centre Management = Yes and save the Control Room", async () => {
      await app.setSetting('Cost Centre Management = Yes');
    });

    await test.step('4. Open Master > Accounts Master and look for Cost Centre with Cost Centre Group and Cost Centre Master', async () => {
      await app.reload({ note: 'Reload so the menu reads the new setting' });
      await app.sleep(3);
      const group = await ccMenuShown(app, 'Cost Centre Group');
      const master = await ccMenuShown(app, 'Cost Centre Master');
      halt(app);
      await app.screenshot('TC_CMAS_050_yes');
      expect(group, 'With Yes: Master > Accounts Master > Cost Centre > Cost Centre Group is shown').toBe(true);
      expect(master, 'With Yes: Master > Accounts Master > Cost Centre > Cost Centre Master is shown').toBe(true);
      await ccPage(app, 'Cost Centre Group');    // waits for the page heading 'Cost Centre Group'
      await ccPage(app, 'Cost Centre Master');   // waits for the page heading 'Cost Centre Master'
      await os.home(app);
    });

    await test.step('5. Switch to QA Grocery and look at Master > Accounts Master', async () => {
      await app.useCompany(GROCERY);
      const group = await ccMenuShown(app, 'Cost Centre Group');
      const master = await ccMenuShown(app, 'Cost Centre Master');
      halt(app);
      await app.screenshot('TC_CMAS_050_grocery');
      expect(group, 'The menu appears only for QA Billing General, not for QA Grocery (Cost Centre Group)').toBe(false);
      expect(master, 'The menu appears only for QA Billing General, not for QA Grocery (Cost Centre Master)').toBe(false);
      await os.home(app);
    });

    await test.step('6. Switch back to QA Billing General, set Cost Centre Management = No and save', async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting('Cost Centre Management = No');
    });

    await test.step('7. Reload the page and look at Master > Accounts Master again', async () => {
      await app.reload({ note: 'Reload the page' });
      await app.sleep(3);
      const group = await ccMenuShown(app, 'Cost Centre Group');
      const master = await ccMenuShown(app, 'Cost Centre Master');
      halt(app);
      await app.screenshot('TC_CMAS_050');
      expect(group, 'With No: Cost Centre Group is absent from the menu').toBe(false);
      expect(master, 'With No: Cost Centre Master is absent from the menu').toBe(false);
      await os.home(app);
    });

    await test.step('8. Restore the original value', async () => {
      await app.note('The fixture puts Cost Centre Management back to its value before the test (QA GST Billing General is open).');
    });
  } finally {
    await app.cleanup(async () => {
      if (!String(app.vars._company ?? '').includes(os.COMPANY)) await app.useCompany(os.COMPANY);
      await os.home(app);
    });
  }
});
