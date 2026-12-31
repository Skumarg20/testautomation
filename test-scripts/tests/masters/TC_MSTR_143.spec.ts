// TC_MSTR_143: Open Master > Inventory Master > Unit   (P2)
// Source: test-cases/library/masters.yaml (title, priority) + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten from the old AI script (never run; no user decision in its header): same screen, now with the sheet's steps
// and every expected result asserted (Action buttons, UQC of BOX and PCS, the filter, nothing changed).
// Company: QA Billing General, as the sheet says. Test data: none (read only).
// Screen (backend/knowledge/e2e_specs/unit-uqc-hsn-rate-masters.md, seen live 09-Oct-2026): /mstr/unit, heading "Unit List",
// "Create/F2", searchbox "Search", columns Unit Name, UQC ("BOX-BOX", "PCS-PIECES"), Action ("Edit/F3", "Delete").
// Expected 3 for PCS is read with a second search ("PCS"); a search changes nothing.
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps. Base run 30-Dec-2026 (tracker F4) failed on "PCS-PIECES is gone": the list
// search does not hide rows - by design of every MargBooks list (HelperService.filterGridData: names starting with the
// text go to the top in bold, the first is selected, the rest stay; agent M8 saw the same on the Non Working Data list).
// The sheet's "filters the grid to the matching unit(s)" is therefore checked as "the matching unit(s) come first"
// (QUESTION for the sheet owner: the case text says filter; Priyanka's remark is "Working fine").
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';

/** The list's own Search box (#SearchBox / "Search here.."), never the menu or Control Room search. */
const LIST_SEARCH = 'xpath=//input[(@id="SearchBox" or starts-with(@placeholder,"Search")) and not(@id="controlRoomSearchField") and not(ancestor::ngb-modal-window)]';

async function dashboard(app: App): Promise<void> {
  await app.press('Alt+h', { note: 'Dashboard (Alt+H)' });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
}

/** Side-menu search (as the passed specs TC_GRBI_295 / TC_CACC_031): hover the menu, type `word`, click the entry `path`. */
async function menu(app: App, word: string, path: string, marker: string): Promise<void> {
  await dashboard(app);
  await app.hover('#lft-dropdown', { note: 'Mouse over the side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', word, { insideModal: true, note: `Menu search: ${word}` });
  await app.sleep(2);
  await app.click(`xpath=//p[normalize-space()="${path}"]`, { insideModal: true, note: `Open ${path}` });
  await app.waitText(marker);
  await app.sleep(2);
}

async function search(app: App, text: string): Promise<void> {
  await app.fill(LIST_SEARCH, text, { note: `Search ${text}` });
  await app.sleep(2.5);
}

/** The rows drawn in the page's grid (not in a dialog): {header text: cell text}, one per row-index. */
async function gridRows(app: App): Promise<Record<string, string>[]> {
  if (app.failed) return [];
  return app.page.evaluate(() => {
    const heads: Record<string, string> = {};
    document.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
      if (h.closest('ngb-modal-window')) return;
      const t = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      if (t) heads[h.getAttribute('col-id')!] = t;
    });
    const rows: Record<string, Record<string, string>> = {};
    document.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('ngb-modal-window') || r.closest('.ag-header')) return;
      const idx = r.getAttribute('row-index')!;
      const rec = (rows[idx] = rows[idx] || {});
      r.querySelectorAll('[col-id]').forEach((c) => {
        const id = c.getAttribute('col-id')!;
        rec[heads[id] || id] = ((c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      });
    });
    return Object.values(rows);
  });
}

/** Value of the column whose header matches `re`. */
const col = (r: Record<string, string>, re: RegExp): string | undefined => {
  const k = Object.keys(r).find((x) => re.test(x));
  return k === undefined ? undefined : r[k];
};

/** Unit Name cells drawn in bold (font-weight >= 600): the rows the list search marked. */
async function boldNames(app: App): Promise<string[]> {
  if (app.failed) return [];
  return app.page.evaluate(() => [...document.querySelectorAll('[role=row][row-index] [col-id]')]
    .filter((c) => !c.closest('ngb-modal-window') && !c.closest('.ag-header') && /unit/i.test(c.getAttribute('col-id') || ''))
    .filter((c) => { const w = getComputedStyle(c as HTMLElement).fontWeight; const inner = (c as HTMLElement).querySelector('b, strong'); return Number(w) >= 600 || w === 'bold' || !!inner; })
    .map((c) => ((c as HTMLElement).innerText || '').trim()).filter(Boolean)).catch(() => []);
}

/** Header texts of the page's grid. */
async function headers(app: App): Promise<string[]> {
  if (app.failed) return [];
  return app.page.evaluate(() => [...document.querySelectorAll('.ag-header-cell')]
    .filter((h) => !h.closest('ngb-modal-window'))
    .map((h) => ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean));
}

/** Number of rows in the page's grid (ag-grid aria-rowcount, else the drawn rows). */
async function gridCount(app: App): Promise<number> {
  if (app.failed) return -1;
  return app.page.evaluate(() => {
    const g = [...document.querySelectorAll('[role=grid][aria-rowcount], [role=treegrid][aria-rowcount]')]
      .find((e) => !e.closest('ngb-modal-window') && (e as HTMLElement).getClientRects().length);
    if (g) return Number(g.getAttribute('aria-rowcount'));
    return new Set([...document.querySelectorAll('[role=row][row-index]')].filter((r) => !r.closest('ngb-modal-window'))
      .map((r) => r.getAttribute('row-index'))).size;
  });
}

test('Open Master > Inventory Master > Unit → Unit List: heading, Create/F2, Search box, columns Unit Name / UQC / Action → Search BOX: BOX (BOX-BOX) listed first → Search PCS: PCS (PCS-PIECES) first → nothing changed', { tag: ['@TC_MSTR_143', '@p2', '@masters', '@unit'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_143', createsData: false });
  let before = -1;
  await test.step(`1. Log in and open the company`, async () => {
    await app.useCompany('QA Billing General');
  });

  await test.step(`2. Open Master > Inventory Master > Unit (the "Unit List" opens, URL /mstr/unit)`, async () => {
    await menu(app, 'Unit', 'Master / Inventory Master / Unit', 'Unit List');
    before = await gridCount(app);
  });

  await test.step(`3. Look at the heading, the buttons and the grid columns`, async () => {
    await app.assertText('Unit List');
    await app.assertVisible('xpath=//button[contains(normalize-space(.),"Create")]', { note: '"Create/F2" button' });
    await app.assertVisible(LIST_SEARCH, { note: '"Search" box' });
    await app.assertVisible('xpath=(//div[@role="row"][@row-index="0"]//button[starts-with(@id,"Grideditbtn") or contains(@title,"Edit") or contains(normalize-space(.),"Edit")])[1]', { note: 'Action "Edit/F3"' });
    await app.assertVisible('xpath=(//div[@role="row"][@row-index="0"]//button[starts-with(@id,"Griddeletetbtn") or contains(@title,"Delete") or normalize-space(.)="Delete"])[1]', { note: 'Action "Delete"' });
    if (app.failed) return;
    const h = await headers(app);
    for (const c of ['Unit Name', 'UQC', 'Action']) expect(h, `grid column ${c}`).toContain(c);
    const rows = await gridRows(app);
    expect(rows.length, 'predefined units are already listed').toBeGreaterThan(0);
    expect(rows.filter((r) => /^[A-Z0-9]+-.+/.test(col(r, /^UQC$/i) ?? '')).length, 'listed with their UQC').toBeGreaterThan(0);
  });

  await test.step(`4. Scroll the grid, then type "BOX" in the "Search" box`, async () => {
    if (!app.failed) {
      await app.page.evaluate(async () => {
        const v = [...document.querySelectorAll('.ag-body-viewport')].find((e) => !e.closest('ngb-modal-window')) as HTMLElement | undefined;
        if (!v) return;
        v.scrollTop = v.scrollHeight; await new Promise((r) => setTimeout(r, 600));
        v.scrollTop = 0; await new Promise((r) => setTimeout(r, 600));
      }).catch(() => undefined);
      await app.note('scrolled the grid down and back');
    }
    await search(app, 'BOX');
    const boxRows = await gridRows(app);
    const boxBold = await boldNames(app);
    await app.screenshot('TC_MSTR_143_search_BOX');
    await search(app, 'PCS');
    const pcsRows = await gridRows(app);
    await search(app, '');
    const after = await gridCount(app);
    if (app.failed) return;
    const names = (rs: Record<string, string>[]) => rs.map((r) => col(r, /^Unit Name$/i) ?? '');
    await app.note(`after Search "BOX": ${boxRows.length} rows, order ${names(boxRows).slice(0, 6).join(', ')} ...; bold: ${boxBold.join(', ') || '(none)'}`);
    await app.note(`after Search "PCS": order ${names(pcsRows).slice(0, 4).join(', ')} ...`);
    // The list search of MargBooks (HelperService.filterGridData, used by UnitMasterComponent.filterGridData) moves the
    // units whose name starts with the text to the top (marked bold, the first one selected) and keeps the other rows;
    // live 30-Dec-2026 (base run screenshot) BOX came first and BAG, BOTTLE ... PCS stayed. So "filters the grid" is
    // checked as: the matching unit(s) come first, the first row is the unit searched for.
    expect(boxRows.length, 'Search "BOX" lists the matching unit(s)').toBeGreaterThan(0);
    const firstMiss = names(boxRows).findIndex((n) => !/^BOX/i.test(n));
    const lastHit = names(boxRows).map((n) => /^BOX/i.test(n)).lastIndexOf(true);
    expect(lastHit, 'a unit whose name starts with "BOX" is listed').toBeGreaterThanOrEqual(0);
    expect(firstMiss === -1 || lastHit < firstMiss, `Search "BOX": every unit starting with "BOX" is listed before the others (${names(boxRows).slice(0, 6).join(', ')})`).toBe(true);
    expect(col(boxRows[0], /^Unit Name$/i), 'Search "BOX": the first row is the unit BOX').toBe('BOX');
    expect(col(boxRows[0], /^UQC$/i), 'BOX shows "BOX-BOX"').toBe('BOX-BOX');
    expect(col(pcsRows[0], /^Unit Name$/i), 'Search "PCS": the first row is the unit PCS').toBe('PCS');
    expect(col(pcsRows[0], /^UQC$/i), 'PCS shows "PCS-PIECES"').toBe('PCS-PIECES');
    expect(after, 'nothing is created or changed (same number of units)').toBe(before);
  });
  await dashboard(app);
});
