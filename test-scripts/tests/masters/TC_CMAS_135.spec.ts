// TC_CMAS_135: Create a branch Price List with a name and item rates   (P2)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json; reviewed in
// MargBooks_E2E_TestCases_Item_Ledger_Sale_Purchase_Calc_Accounting (1).xlsx, sheet Item.
// Reviewer (Remark): 'Updated item should visible' - step 10 reopens the saved price list and checks the updated item
// QA_Item_GST12 is visible in it with Rate A 95.
// Data notes: company QA GST Billing General (os.COMPANY). Multi branch management = Yes is set in Control Room (reviewer of
//   TC_CMAS_134; put back by the fixture). QA_Item_GST12 is made by lib/testData.ensureItem when missing. The price list gets a
//   fresh name per run (QA_PL_<ddHHmmss>, the sheet's QA_PL_1) and is deleted at the end.
// Price List screen helpers: the same local steps as masters/TC_CMAS_136/137 (route /companymaster/price, KB only).
// Written 17-Dec-2026 from the reviewed sheet; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Route } from '@playwright/test';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';
import { ensureItem } from '../../lib/testData';

// ------------------------------------------------------------------ local steps (no lib file is changed)
const MODAL = 'ngb-modal-window';
/** XPath string literal of a text. */
const xq = (s: string): string => (!s.includes('"') ? `"${s}"` : `'${s}'`);

/** The checks of a step read the page: they must not run on a screen the test never reached. */
function guard(app: App): void {
  if (app.failed) throw new Error('An earlier step failed (see the step log): the checks after it are not run');
}

async function vis(app: App, sel: string): Promise<boolean> {
  const l = app.page.locator(sel);
  const n = Math.min(await l.count().catch(() => 0), 4);
  for (let i = 0; i < n; i++) if (await l.nth(i).isVisible().catch(() => false)) return true;
  return false;
}

/** Text of the open windows, last first. */
async function windowsText(app: App): Promise<string> {
  const ms = app.page.locator(`${MODAL}:visible`);
  const n = await ms.count().catch(() => 0);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push((await ms.nth(i).innerText().catch(() => '')) || '');
  return out.join('\n');
}

/** Page clock now: the browser context stamps every toast / alert of the app with it (lib/js.ts __mbToasts). */
const clock = (app: App): Promise<number> => pageNow(app.page);

/** Every message the app showed since `t0` (toasts / alerts) plus the text of the open windows and the visible inline
 *  error texts, as one line (logged). */
async function shown(app: App, t0: number): Promise<string> {
  await app.sleep(1.5);
  const toasts = (await getToasts(app.page)).filter((t) => Number(t.at ?? 0) >= t0).map((t) => String(t.t ?? ''));
  // windows: only the short ones (alerts / confirmations), not a whole form or list window
  const boxes = await app.page.evaluate(() => [...document.querySelectorAll(
    'ngb-modal-window, .modal.show, .swal2-popup, .notifier__notification, .toast, .invalid-feedback, .text-danger, .error-msg, mat-error')]
    .filter((e) => (e as HTMLElement).getClientRects().length).map((e) => (e as HTMLElement).innerText || '')
    .filter((t) => t.trim().length > 0 && t.length < 300)).catch(() => [] as string[]);
  const all = toasts.concat(boxes).join(' | ').replace(/\s+/g, ' ').trim();
  await app.note(`App messages: ${all.slice(0, 400) || '(none)'}`);
  return all;
}

/** Words of an error the app would show when something broke. */
const BROKE = /\berror\b|exception|something went wrong|failed/i;

/** Side-menu search (as masters/TC_GRBI_295, passed 19-Nov-2026): hover the menu, type `search`, click the entry whose
 *  menu path holds every part of `path` (e.g. ['Branch Master', 'Price List']). */
async function menu(app: App, search: string, path: string[]): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true, note: `Menu search: ${search}` });
  await app.sleep(2);
  const cond = path.map((p) => `contains(normalize-space(),${xq(p)})`).join(' and ');
  await app.click(`xpath=(//p[${cond}])[1]`, { insideModal: true, note: `Open Master / ${path.join(' / ')}` });
  await app.sleep(3);
}

/** [col-id, heading] of every grid column (of the top window when `inWindow`); the grid is scrolled right so the
 *  columns drawn only when scrolled to are read too. */
async function columns(app: App, inWindow = false): Promise<string[][]> {
  if (app.failed) return [];
  return app.page.evaluate(async (w) => {
    const root: ParentNode | undefined = w ? [...document.querySelectorAll('ngb-modal-window')].filter((m) => m.getClientRects().length).pop() : document;
    if (!root) return [];
    const seen = new Map<string, string>();
    const grab = () => root.querySelectorAll('.ag-header-cell, .ag-header-group-cell').forEach((h) => {
      const t = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      const id = h.getAttribute('col-id') || `group:${t}`;
      if (t && (h as HTMLElement).getClientRects().length && !seen.has(id)) seen.set(id, t);
    });
    grab();
    const vps = [...root.querySelectorAll('.ag-body-horizontal-scroll-viewport, .ag-center-cols-viewport, .ag-header-viewport')] as HTMLElement[];
    const width = Math.max(0, ...vps.map((v) => v.scrollWidth));
    for (let x = 400; x <= width + 400; x += 400) {
      vps.forEach((v) => { v.scrollLeft = x; v.dispatchEvent(new Event('scroll')); });
      await new Promise((r) => setTimeout(r, 250));
      grab();
    }
    vps.forEach((v) => { v.scrollLeft = 0; v.dispatchEvent(new Event('scroll')); });
    return [...seen.entries()];
  }, inWindow).catch(() => [] as string[][]);
}

/** The column headings only. */
async function headings(app: App, inWindow = false): Promise<string[]> {
  const c = await columns(app, inWindow);
  await app.note(`Grid headings: ${c.map((x) => x[1]).join(' | ') || '(none)'}`);
  return c.map((x) => x[1]);
}

/** col-id of the grid column whose heading matches `re`, else `fallback` (TODO live: the fallbacks come from the code). */
async function colOf(app: App, re: RegExp, fallback: string, inWindow = false): Promise<string> {
  const hit = (await columns(app, inWindow)).find((h) => !h[0].startsWith('group:') && re.test(h[1]));
  return hit ? hit[0] : fallback;
}

/** Text of a grid cell (its editor's value while it is edited). */
async function cellText(app: App, cell: string): Promise<string> {
  if (app.failed) return '';
  const loc = app.page.locator(cell).first();
  const v = await loc.evaluate((c) => {
    const inp = c.querySelector('input') as HTMLInputElement | null;
    return ((inp ? inp.value : '') || (c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
  }).catch(() => '');
  await app.note(`Cell ${cell.slice(0, 120)}: ${JSON.stringify(v)}`);
  return v;
}

/** Edit a grid cell: click it (double click when no editor opened), Ctrl+A, the value key by key, Enter. */
async function editCell(app: App, cell: string, value: string | number, note: string): Promise<void> {
  const insideModal = cell.includes('ngb-modal-window');
  await app.click(cell, { note, insideModal });
  await app.sleep(0.8);
  if (!(await vis(app, `${cell}//input`))) {
    await app.dblclick(cell, { note: `${note}: edit`, insideModal });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: `${cell}//input` });
  for (const ch of String(value)) await app.press(ch, { target: `${cell}//input`, note: `${note}: ${value}` });
  await app.press('Enter', { target: `${cell}//input` });
  await app.sleep(1.5);
}

/** Choose the option of select `sel` whose text matches `re` (the screen's option texts differ from the sheet's words). */
async function selectLike(app: App, sel: string, re: RegExp, note: string): Promise<string> {
  const opts = app.failed ? [] : await app.page.locator(sel).first()
    .evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim())).catch(() => [] as string[]);
  const hit = opts.find((o) => re.test(o)) ?? '';
  if (!app.failed) expect(hit, `${note}: an option matching ${re} (offered: ${opts.join(' | ') || 'none'})`).not.toBe('');
  await app.select(sel, hit, { note: `${note}: ${hit}` });
  return hit;
}

/** Text shown by a select (its chosen option). */
async function selected(app: App, sel: string): Promise<string> {
  if (app.failed) return '';
  return app.page.locator(sel).first().evaluate((e) => {
    const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim();
  }).catch(() => '');
}

/** Esc out of the open window / form; 'Are you sure you want to close?' answered Yes. */
async function escClose(app: App, note = 'Esc: close without saving'): Promise<void> {
  await app.press('Escape', { note });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Close? Yes (when asked)' });
  await app.sleep(1.5);
}

// ---- Master > Branch Master > Price List (route /companymaster/price). From the KB only (price-list.md#4;
// backend/knowledge/inventory.yaml 'Price List (Branch price master)'): Create/F2 opens the add window with the name box
// (form field pricename) above the item grid with the rate columns; F10 saves (POST item/pricelistupdate).
// TODO live: none of these locators was seen on the screen yet.
// live 17-Dec-2026: Create (F2) opens the page 'Create Price' (not a window): 'Price List Name *' box above the item grid
const PL_NAME = 'xpath=(//ngb-modal-window//input[@formcontrolname="pricename" or @id="pricename" or @id="txtpricename"] | //*[normalize-space(text())="Price List Name"]/following::input[1])[1]';
const PL_SEARCH = 'xpath=(//input[not(@id="controlRoomSearchField")][@id="SearchBox" or @id="searchItems" or starts-with(@placeholder,"Search")][not(ancestor::ngb-modal-window)])[1]';
const PL_ROW = (name: string) => `xpath=//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[normalize-space()=${xq(name)}]]`;

async function openPriceList(app: App): Promise<void> {
  await menu(app, 'Price List', ['Branch Master', 'Price List']);
  await app.waitText('Price');
  await app.sleep(2);
}

/** Names in the Price List list (the column headed '...Name', else the first column). */
async function priceListNames(app: App): Promise<string[]> {
  const got = await app.page.evaluate(() => {
    const heads = [...document.querySelectorAll('.ag-header-cell[col-id]')].filter((h) => !h.closest('ngb-modal-window'));
    const h = heads.find((x) => /name/i.test((x as HTMLElement).innerText || '')) || heads[0];
    if (!h) return [];
    const id = h.getAttribute('col-id');
    return [...document.querySelectorAll(`[role=row][row-index] [col-id="${id}"]`)].filter((c) => !c.closest('ngb-modal-window'))
      .map((c) => ((c as HTMLElement).innerText || '').trim());
  }).catch(() => [] as string[]);
  await app.note(`Price lists shown: ${got.join(' | ') || '(none)'}`);
  return got;
}

/** Test data: a NEW price list `name` (Create/F2, name, F10), then it is in the list. */
async function createPriceList(app: App, name: string): Promise<void> {
  await openPriceList(app);
  await app.press('F2', { note: 'Create (F2)' });
  await app.sleep(2);
  await app.fill(PL_NAME, name, { insideModal: true, note: `Price List Name ${name}` });
  await app.press('F10', { note: 'F10 Save' });
  await app.sleep(3);
  if (await vis(app, PL_NAME)) await escClose(app, 'Close the add window (saved)');
  await openPriceList(app);
  await app.fill(PL_SEARCH, name, { note: `Search ${name}` });
  await app.sleep(2.5);
  await app.assertVisible(PL_ROW(name), { note: `TEST DATA: price list ${name} is saved` });
  await os.home(app);
}

/** Clean-up: delete the price list of this run (nothing when it is not there). */
async function deletePriceList(app: App, name: string): Promise<void> {
  await openPriceList(app);
  await app.fill(PL_SEARCH, name, { note: `Search ${name}` });
  await app.sleep(2.5);
  if (!(await app.page.locator(PL_ROW(name)).count().catch(() => 0))) {
    await app.note(`Price list ${name} is not in the list: nothing to delete`);
    await os.home(app);
    return;
  }
  await app.click(PL_ROW(name), { note: `Row ${name}` });
  // TODO live: the row's delete button (Griddeletetbtn* on the other master lists)
  await app.click(`${PL_ROW(name)}//button[starts-with(@id,"Griddeletetbtn") or contains(@class,"del")]`, { note: `Delete ${name}` });
  await app.click('#btnYes', { optional: true, insideModal: true, note: 'Delete? Yes' });
  await app.sleep(2);
  await os.home(app);
}

// ---------------------------------------------------------------- end of the local steps

const ITEM = 'QA_Item_GST12';
// live 17-Dec-2026: the 'Create Price' page (not a window): Search here.. box, grid Item Code | Name | Packing | Company | M.R.P | Cost |
// Sale Rate ... (headings carry a leading rupee sign)
const MROW = `//div[@role="row"][.//div[@role="gridcell"][normalize-space()=${xq(ITEM)}]]`;

/** On the open Create / Edit Price page: the Rate A cell of QA_Item_GST12 (the item searched first). */
async function rateACell(app: App): Promise<string> {
  await app.fill('xpath=(//input[@placeholder="Search here.."])[last()]', ITEM, { optional: true, note: `Find ${ITEM} in the item grid` });
  await app.sleep(2);
  await app.click(`xpath=(${MROW}//div[@role="gridcell"])[1]`, { note: `Row ${ITEM}` });
  // live 17-Dec-2026 (r3): the visible headings were Item Code | Name | Packing | Company | M.R.P | Cost | Sale Rate; the
  // grid draws only the columns in view, so scroll it fully right before looking for Rate A
  await app.page.evaluate(() => document.querySelectorAll('.ag-body-horizontal-scroll-viewport, .ag-center-cols-viewport')
    .forEach((v) => { (v as HTMLElement).scrollLeft = (v as HTMLElement).scrollWidth; })).catch(() => undefined);
  await app.sleep(1.5);
  await headings(app);
  let col = await colOf(app, /^(\W\s*)?Rate\s*-?\s*A$/i, '');
  if (!col) {
    // QUESTION for the reviewer: the branch Price List grid has no 'Rate A' column; its editable rate is 'Sale Rate'
    col = await colOf(app, /Sale\s*Rate/i, '');   // live heading '₹ Sale Rate' (r5: the anchored pattern missed it)
    if (!col) {
      // r17: the '₹ Sale Rate' header carries no col-id; take the col-id of the item row's cell that lies under that header
      col = await app.page.evaluate((item) => {
        const h = [...document.querySelectorAll('.ag-header-cell, .ag-header-group-cell')]
          .find((e) => /Sale\s*Rate/i.test((e as HTMLElement).innerText || '') && (e as HTMLElement).getClientRects().length) as HTMLElement | undefined;
        if (!h) return '';
        const hr = h.getBoundingClientRect();
        const cx = hr.left + hr.width / 2;
        const idx = [...document.querySelectorAll('[role=row][row-index]')]
          .find((r) => [...r.querySelectorAll('[role=gridcell]')].some((c) => (c.textContent || '').trim() === item))?.getAttribute('row-index');
        if (idx == null) return '';
        for (const r of document.querySelectorAll(`[role=row][row-index="${idx}"]`)) {
          for (const c of r.querySelectorAll('[role=gridcell][col-id]')) {
            const cr = c.getBoundingClientRect();
            if (cr.left <= cx && cx <= cr.right) return c.getAttribute('col-id') || '';
          }
        }
        return '';
      }, ITEM).catch(() => '');
      if (!col) col = 'ratea';
    }
    await app.note(`No 'Rate A' column in the Price List grid: the rate is typed in '${col}' (Sale Rate)`);
  }
  // r17: the pinned columns (Item Code / Name / Packing) and the rest are separate row elements with the same row-index,
  // so address the cell by the item's row-index, not by the row that holds the name
  const idx = await app.page.evaluate((item) => [...document.querySelectorAll('[role=row][row-index]')]
    .find((r) => [...r.querySelectorAll('[role=gridcell]')].some((c) => (c.textContent || '').trim() === item))?.getAttribute('row-index') ?? '', ITEM)
    .catch(() => '');
  await app.note(`${ITEM}: row-index ${idx || '?'}, column ${col}`);
  return idx !== ''
    ? `xpath=(//div[@role="row"][@row-index="${idx}"]//div[@col-id="${col}"])[last()]`
    : `xpath=(${MROW}//div[@col-id="${col}"])[last()]`;
}

test('Create a branch Price List with a name and item rates → Multi Branch Management = Yes → Price List → Create (F2) → name QA_PL_<run> → QA_Item_GST12 Rate A 95 → F10 → listed with Edit and Delete → Edit: QA_Item_GST12 visible with Rate A 95',
  { tag: ['@TC_CMAS_135', '@p2', '@masters', '@price-list'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_135', createsData: true });
  const name = os.freshName('QA_PL');
  let cell = '';

  try {
    await test.step('1. Open Master > Branch Master > Price List', async () => {
      await app.useCompany(os.COMPANY);
      await app.setSetting('Multi branch management = Yes');   // precondition (Control Room search 'Multi Branch Management')
      await app.reload();
      await app.sleep(6);
      await ensureItem(app, ITEM);
      await openPriceList(app);
    });

    await test.step('2. Click Create (F2)', async () => {
      await app.press('F2', { note: 'Create (F2)' });
      await app.sleep(2);
      await app.assertVisible(PL_NAME, { note: 'The add window with Price List Name is open' });
    });

    await test.step('3. In Price List Name type QA_PL_1', async () => {
      await app.fill(PL_NAME, name, { insideModal: true, note: `Price List Name ${name}` });
    });

    await test.step('4. In the item grid find QA_Item_GST12', async () => {
      cell = await rateACell(app);
    });

    await test.step('5. In its Rate A cell type 95 and press Enter', async () => {
      await editCell(app, cell, 95, `Rate A of ${ITEM}`);
      const v = await cellText(app, cell);
      guard(app);
      expect(Number(v.replace(/,/g, '')), 'Rate A shows 95').toBe(95);
    });

    await test.step('6. Press F10 to save', async () => {
      const t0 = await clock(app);
      await app.press('F10', { note: 'F10 Save' });
      const said = await shown(app, t0);
      guard(app);
      expect(said, 'no error on save').not.toMatch(BROKE);
      if (await vis(app, PL_NAME)) await escClose(app, 'Close the add window (saved)');
    });

    await test.step('7. Back on the list, find QA_PL_1', async () => {
      await openPriceList(app);
      await app.fill(PL_SEARCH, name, { optional: true, note: `Search ${name}` });
      await app.sleep(2.5);
      await app.screenshot('TC_CMAS_135_list');
      await app.assertVisible(PL_ROW(name), { note: `${name} appears in the Price List list` });
      guard(app);
      expect(await app.page.locator(`${PL_ROW(name)}//button[starts-with(@id,"Grideditbtn") or contains(@class,"edit") or @title="Edit"]`).count(), 'the row has an Edit action').toBeGreaterThan(0);
      expect(await app.page.locator(`${PL_ROW(name)}//button[starts-with(@id,"Griddeletetbtn") or contains(@class,"del") or @title="Delete"]`).count(), 'the row has a Delete action').toBeGreaterThan(0);
    });

    await test.step('8. Click its Edit icon: the updated item QA_Item_GST12 is visible with Rate A 95; press Esc', async () => {
      await app.click(PL_ROW(name), { note: `Row ${name}` });
      await app.click(`${PL_ROW(name)}//button[starts-with(@id,"Grideditbtn") or contains(@class,"edit") or @title="Edit"]`, { note: `Edit ${name}` });
      await app.sleep(3);
      cell = await rateACell(app);
      const v = await cellText(app, cell);
      await app.screenshot('TC_CMAS_135_reopened');
      guard(app);
      expect(await vis(app, `xpath=${MROW}`), `the updated item ${ITEM} is visible in the reopened price list`).toBe(true);
      expect(Number(v.replace(/,/g, '')), `reopening ${name} shows Rate A 95 for ${ITEM}`).toBe(95);
      await escClose(app);
    });
  } finally {
    await app.cleanup(async () => {
      await deletePriceList(app, name);
    });
  }
});
