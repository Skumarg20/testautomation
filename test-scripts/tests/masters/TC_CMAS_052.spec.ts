// TC_CMAS_052: Cost Centre Group refuses an empty or duplicate name   (P2)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Company: the sheet's "QA Billing General" -> QA GST Billing General (os.COMPANY).
// Setting: Control Room 'Cost Centre Management' (select#ddl411) = Yes; the fixture puts the original value back.
// Test data the script makes itself: group QA_CCG_1_CMAS_052_<time> (the sheet's QA_CCG_1 "already exists"), created
// first with the same form; deleted at the end.
// "Nothing saved" for the empty name is checked by the number of rows of the list (before / after), read with an empty search.
// Message texts are UNVERIFIED in the sheet: the empty name must show a required mark or message at Group Name, the
// duplicate a message naming it a duplicate (already / exist / duplicate).
// NOT seen live: the whole Cost Centre Group screen.
// Destructive: creates one Cost Centre Group (deleted at the end); one setting is changed and put back by the fixture.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as oms from '../../lib/outstandingMoreSteps';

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

test('Cost Centre Group refuses an empty or duplicate name → F2 → empty Group Name → F10 → refused, Group Name marked required → QA_CCG_1 (exists) → F10 → duplicate-name message → only one QA_CCG_1 in the list',
  { tag: ['@TC_CMAS_052', '@p2', '@masters', '@cost-centre', '@validation'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_052', createsData: true });
  const name = os.freshName('QA_CCG_1_CMAS_052');
  let rowsBefore = -1;
  let emptySaid = '';
  let dupSaid = '';

  try {
    await test.step('1. Log in as an Admin user (all Master rights) and open the company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting('Cost Centre Management = Yes');   // precondition
      await app.reload({ note: 'Reload so the menu reads the setting' });
      await app.sleep(3);
      await ccCreateGroup(app, name);   // precondition: group QA_CCG_1 already exists
    });

    await test.step('2. Open Master > Accounts Master > Cost Centre > Cost Centre Group (the group list opens)', async () => {
      await ccPage(app, 'Cost Centre Group');
      rowsBefore = await listRows(app);
      await app.note(`Groups listed: ${rowsBefore}`);
    });

    await test.step('3. Press F2, leave Group Name empty, press F10', async () => {
      await app.press('F2', { note: 'F2' });
      await app.sleep(2);
      await app.assertValue(GROUP_NAME, '', { note: 'Group Name empty' });
      emptySaid = await ccF10(app);
    });

    await test.step('4. Look at the Group Name field and any message', async () => {
      const marked = await app.page.locator(GROUP_NAME).first().evaluate((e) => {
        const box = e.closest('.form-group, .col, div') as HTMLElement | null;
        return e.classList.contains('ng-invalid') || e.getAttribute('aria-invalid') === 'true'
          || /required|!|enter/i.test(box?.innerText || '');
      }).catch(() => false);
      const msg = `${emptySaid} | ${(await oms.windowsText(app)).replace(/\s+/g, ' ').slice(0, 200)}`;
      await app.note(`Empty name: marked=${marked}; ${msg}`);
      halt(app);
      await app.screenshot('TC_CMAS_052_empty');
      expect(emptySaid, 'Empty name: save refused').not.toMatch(/saved successfully/i);
      expect(marked || /required|group name/i.test(msg), "Empty name: Group Name marked required (red '!' / required message)").toBe(true);
    });

    await test.step('5. Type QA_CCG_1 in Group Name (same as the existing group) and press F10', async () => {
      await app.click('ngb-modal-window #btnOk >> visible=true', { optional: true, insideModal: true, note: 'close the message (when one is open)' });
      await app.fill(GROUP_NAME, name, { note: `Group Name ${name} (exists)` });
      dupSaid = await ccF10(app);
    });

    await test.step('6. Read the message', async () => {
      const msg = `${dupSaid} | ${(await oms.windowsText(app)).replace(/\s+/g, ' ').slice(0, 200)}`;
      await app.note(`Duplicate name: ${msg}`);
      halt(app);
      await app.screenshot('TC_CMAS_052_duplicate');
      expect(dupSaid, 'Duplicate name: save refused').not.toMatch(/saved successfully/i);
      expect(msg, 'Duplicate name: refused with a duplicate-name message').toMatch(/already|exist|duplicate/i);
    });

    await test.step('7. Press Esc and search the list for QA_CCG_1', async () => {
      await app.click('ngb-modal-window #btnOk >> visible=true', { optional: true, insideModal: true, note: 'close the message (when one is open)' });
      await ccClose(app);
      await ccPage(app, 'Cost Centre Group');
      const rowsAfter = await listRows(app);
      await ccSearch(app, name);
      const ours = await app.page.locator(`xpath=${ccRow(name)}`).count();
      halt(app);
      await app.screenshot('TC_CMAS_052');
      expect(rowsAfter, 'Empty name: nothing saved (the list has as many groups as before)').toBe(rowsBefore);
      expect(ours, 'The list still has only one QA_CCG_1').toBe(1);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await ccDeleteGroup(app, name);
      await os.home(app);
    });
  }
});

/** Rows of the open group list (search empty). */
async function listRows(app: App): Promise<number> {
  await ccSearch(app, '');
  return app.page.locator('xpath=//div[@role="row"][@row-index][not(ancestor::ngb-modal-window)]').count();
}
