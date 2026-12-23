// TC_CMAS_053: Cost Centre Group cannot be placed under itself or its own sub-group   (P2)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Company: the sheet's "QA Billing General" -> QA GST Billing General (os.COMPANY).
// Setting: Control Room 'Cost Centre Management' (select#ddl411) = Yes; the fixture puts the original value back.
// Test data the script makes itself: group QA_CCG_1_CMAS_053_<time> (the sheet's QA_CCG_1) and its child
// QA_CCG_1a_CMAS_053_<time> (Under Group = the first; the sheet's QA_CCG_1a); both deleted at the end (child first).
// Under Group options are read from the control (a <select>, or the open list of a type-ahead). "Nothing is changed" is
// checked by reopening both groups: their Under Group values are the same as at the start.
// NOT seen live: the whole Cost Centre Group screen.
// Destructive: creates two Cost Centre Groups (deleted at the end); one setting is changed and put back by the fixture.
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

test('Cost Centre Group cannot be placed under itself or its own sub-group → edit QA_CCG_1: Under Group offers neither QA_CCG_1 nor QA_CCG_1a → Esc → edit QA_CCG_1a: QA_CCG_1a not offered, QA_CCG_1 is → nothing changed',
  { tag: ['@TC_CMAS_053', '@p2', '@masters', '@cost-centre', '@validation'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_053', createsData: true });
  const parent = os.freshName('QA_CCG_1_CMAS_053');
  const child = parent.replace('QA_CCG_1_', 'QA_CCG_1a_');
  let parentOpts: string[] = [];

  try {
    await test.step('1. Log in as an Admin user (all Master rights) and open the company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting('Cost Centre Management = Yes');   // precondition
      await app.reload({ note: 'Reload so the menu reads the setting' });
      await app.sleep(3);
      await ccCreateGroup(app, parent);          // precondition: QA_CCG_1
      await ccCreateGroup(app, child, parent);   // precondition: QA_CCG_1a under QA_CCG_1
    });

    await test.step('2. Open Master > Accounts Master > Cost Centre > Cost Centre Group (the group list opens)', async () => {
      await ccPage(app, 'Cost Centre Group');
    });

    await test.step('3. Select QA_CCG_1 and press F3 (or click the Edit icon)', async () => {
      await openGroup(app, parent);
    });

    await test.step('4-5. Click the Under Group dropdown to open its list; Read every option offered', async () => {
      parentOpts = await underOptions(app);
      await app.note(`Under Group options for ${parent}: ${parentOpts.join(' | ')}`);
      halt(app);
      await app.screenshot('TC_CMAS_053_parent');
      expect(parentOpts.length, 'the Under Group list was read').toBeGreaterThan(0);
      expect(parentOpts, 'When editing QA_CCG_1, Under Group does not offer QA_CCG_1 itself').not.toContain(parent);
      expect(parentOpts, 'When editing QA_CCG_1, Under Group does not offer its child QA_CCG_1a').not.toContain(child);
    });

    await test.step('6. Press Esc to close without saving', async () => {
      await ccClose(app);
    });

    await test.step('7. Edit QA_CCG_1a and open its Under Group list', async () => {
      await ccPage(app, 'Cost Centre Group');
      await openGroup(app, child);
      const opts = await underOptions(app);
      await app.note(`Under Group options for ${child}: ${opts.join(' | ')}`);
      halt(app);
      await app.screenshot('TC_CMAS_053');
      expect(opts, 'When editing QA_CCG_1a, QA_CCG_1a itself is not offered').not.toContain(child);
      expect(opts, 'When editing QA_CCG_1a, QA_CCG_1 is offered').toContain(parent);
      await ccClose(app);
      // Nothing is changed: QA_CCG_1 is still at the top level and QA_CCG_1a still under QA_CCG_1
      await ccPage(app, 'Cost Centre Group');
      await openGroup(app, parent);
      expect((await underValue(app)), 'Nothing is changed: QA_CCG_1 is still at the top level').toMatch(/^(|Primary.*)$/i);
      await ccClose(app);
      await ccPage(app, 'Cost Centre Group');
      await openGroup(app, child);
      expect((await underValue(app)), 'Nothing is changed: QA_CCG_1a is still under QA_CCG_1').toBe(parent);
      await ccClose(app);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await ccDeleteGroup(app, child);
      await ccDeleteGroup(app, parent);
      await os.home(app);
    });
  }
});

/** In the open group list: search the group, click its row, F3: the form is open on it. */
async function openGroup(app: App, name: string): Promise<void> {
  await ccSearch(app, name);
  await app.click(`xpath=(${ccRow(name)}//div[@role="gridcell"][normalize-space()="${name}"])[1]`, { note: `Select ${name}` });
  await app.press('F3', { note: 'F3 (edit)' });
  await app.sleep(2);
  await app.assertValue(GROUP_NAME, name, { note: `the form is open on ${name}` });
}

/** The Under Group value of the open form. */
async function underValue(app: App): Promise<string> {
  const { sel } = await underControl(app);
  const v = await app.page.locator(sel).first().evaluate((e) => e.tagName === 'SELECT'
    ? ((e as HTMLSelectElement).selectedOptions[0]?.text || '') : (e as HTMLInputElement).value).catch(() => '?');
  halt(app);
  return v.trim();
}
