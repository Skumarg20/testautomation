// TC_CMAS_206: Opening stock for a garment item by size and colour   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Garment (sheet; Parameters wise Inventory on - checked with app.assertSetting, never changed).
// Item: QA_Shirt with Size and Colour parameters (sheet; QA data backend/config/qa_data.json: QA_Shirt Black/S QA-SH1 = 11110001).
// Data note: the sheet's Style QA-SH1 is the style of the shared variants 11110001-11110004 that sale cases use (min / target
// stock in qa_data.json); writing an opening of 2 there would change their stock. The row is entered with a NEW style per
// run, QA-SH<time> (Size S, Colour Black, as the sheet), so only this run's row is read, and it is put back to 0 at the end.
// Screens: Master > Opening Balance > Stock > Store List > Main Store > item (sales/TC_MCAU_047, passed). The 'Selected Item'
// window's fields are found by their header text (Size / Colour / Style / Opening Qty) as masters/TC_CHEM_031 reads the
// batch grid: their ids are in no source. TODO live.
// Destructive: adds an opening row (qty 2) for a new style of QA_Shirt in QA Garment; set back to 0 at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts } from '../../lib/safety';

const COMPANY = 'QA Garment';
const ITEM = 'QA_Shirt';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const COLS = {
  size: /^size/i,
  colour: /^colou?r/i,
  style: /^style/i,
  qty: /opening\s*qty|^qty|quantity/i,
};
type Col = keyof typeof COLS;

test('Opening stock for a garment item by size and colour → Opening Balance > Stock, Main Store, QA_Shirt → Size S, Colour Black, Style, Opening Qty 2 → Save → updated; the store shows S / Black with qty 2',
  { tag: ['@TC_CMAS_206', '@p2', '@inventory', '@opening-stock', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_206', createsData: true });
  const style = os.freshName('QA-SH').replace('_', '');
  let row = '0';
  let saved = false;

  try {
    await test.step('Precondition: QA Garment (Parameters wise Inventory = Yes); item QA_Shirt with Size and Colour', async () => {
      await app.useCompany(COMPANY);
      await app.assertSetting('Parameters wise Inventory = Yes');
    });

    await test.step('1. Open Master > Opening Balance > Stock', async () => {
      await os.home(app);
      await app.openScreen('opening_stock', { note: 'Master > Opening Balance > Stock' });
      await app.sleep(2);
    });

    await test.step("2. In 'Store List' select Main Store and press Enter", async () => {
      await app.waitText('Main Store');
      await app.click('xpath=//*[normalize-space(text())="Main Store"]', { note: "'Store List': Main Store" });
      await app.press('Enter');
      await app.sleep(2);
    });

    await test.step("3. Select QA_Shirt and press Enter ('Selected Item' window)", async () => {
      await app.waitText(ITEM);
      await app.click(`xpath=//*[normalize-space(text())="${ITEM}"]`, { note: ITEM });
      await app.press('Enter');
      await app.waitText('Selected Item');
      await app.sleep(2);
      for (const c of ['size', 'colour', 'style', 'qty'] as Col[]) {
        const id = await colId(app, c);
        halt(app);
        expect(id, `the 'Selected Item' window has a ${c} column`).toBeTruthy();
      }
      const r = await rowWhere(app, 'style', '');
      halt(app);
      expect(r, "a new (empty) row in the 'Selected Item' window").not.toBeNull();
      row = r ?? '0';
    });

    await test.step('4. Size: S', async () => { await typeCell(app, row, 'size', 'S'); });
    await test.step('5. Colour: Black', async () => { await typeCell(app, row, 'colour', 'Black'); });
    await test.step(`6. Style: QA-SH1 (this run: ${style}, see the data note)`, async () => { await typeCell(app, row, 'style', style); });
    await test.step('7. Opening Qty: 2', async () => { await typeCell(app, row, 'qty', '2'); });

    await test.step('8. Click Save', async () => {
      const mark = (await getToasts(app.page)).length;
      await app.click('xpath=//button[contains(normalize-space(.),"Save")] >> visible=true >> nth=-1', { note: 'Save' });
      await app.sleep(3);
      const said = (await getToasts(app.page)).slice(mark).map((t) => String(t.t ?? '')).join(' | ');
      await app.note(`save: ${said}`);
      await app.screenshot('TC_CMAS_206_saved');
      saved = true;
      halt(app);
      expect(said, 'Opening stock updated for QA_Shirt S / Black').toMatch(/(saved|updated) successfully/i);
    });

    await test.step('Check: the selected store shows that size / colour with qty 2 (Main Store > QA_Shirt opened again)', async () => {
      await openSelectedItem(app);
      const r = await rowWhere(app, 'style', style);
      halt(app);
      expect(r, `the row of style ${style} is stored in Main Store`).not.toBeNull();
      row = r ?? '0';
      expect(await cellText(app, row, 'size'), 'Size S').toBe('S');
      expect(await cellText(app, row, 'colour'), 'Colour Black').toMatch(/^black$/i);
      expect(os.num(await cellText(app, row, 'qty')), 'Opening Qty 2').toBe(2);
      await app.screenshot('TC_CMAS_206');
      await leaveWithoutSaving(app);
    });
  } finally {
    await app.cleanup(async () => {
      await leaveWithoutSaving(app);
      if (saved) {
        // put this run's row back to 0 (the variant's stock as before the test)
        await openSelectedItem(app);
        const r = await rowWhere(app, 'style', style);
        if (r !== null) {
          await typeCell(app, r, 'qty', '0');
          await app.click('xpath=//button[contains(normalize-space(.),"Save")] >> visible=true >> nth=-1', { note: 'Save (opening back to 0)' });
          await app.sleep(3);
        }
        await leaveWithoutSaving(app);
      }
    });
  }
});

// ------------------------------------------------------------------------------------------------ local steps

/** Opening Balance > Stock > Main Store > QA_Shirt: the 'Selected Item' window. */
async function openSelectedItem(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('opening_stock', { note: 'Master > Opening Balance > Stock' });
  await app.sleep(2);
  await app.click('xpath=//*[normalize-space(text())="Main Store"]', { note: "'Store List': Main Store" });
  await app.press('Enter');
  await app.sleep(2);
  await app.waitText(ITEM);
  await app.click(`xpath=//*[normalize-space(text())="${ITEM}"]`, { note: ITEM });
  await app.press('Enter');
  await app.waitText('Selected Item');
  await app.sleep(2);
}

/** col-id of the column (top window, else the page) whose header matches the column's pattern ('' when there is none). */
async function colId(app: App, col: Col): Promise<string> {
  if (app.failed) return '';
  return app.page.evaluate((src) => {
    const re = new RegExp(src, 'i');
    const wins = [...document.querySelectorAll('ngb-modal-window')].filter((e) => (e as HTMLElement).getClientRects().length);
    const root: ParentNode = wins.length ? wins[wins.length - 1] : document;
    const h = [...root.querySelectorAll('.ag-header-cell[col-id]')].find((x) => re.test(((x as HTMLElement).innerText || '').trim()));
    return h ? h.getAttribute('col-id') || '' : '';
  }, COLS[col].source).catch(() => '');
}

/** row-index of the first row whose `col` cell text is `text` ('' = the empty row); null when there is none. */
async function rowWhere(app: App, col: Col, text: string): Promise<string | null> {
  const id = await colId(app, col);
  if (!id) return null;
  return app.page.evaluate(([cid, want]) => {
    const wins = [...document.querySelectorAll('ngb-modal-window')].filter((e) => (e as HTMLElement).getClientRects().length);
    const root: ParentNode = wins.length ? wins[wins.length - 1] : document;
    const idx = [...new Set([...root.querySelectorAll('[role=row][row-index]')].map((r) => r.getAttribute('row-index')))];
    for (const i of idx) {
      const c = root.querySelector(`[role=row][row-index="${i}"] [col-id="${cid}"]`) as HTMLElement | null;
      const v = c ? ((c.querySelector('input') as HTMLInputElement | null)?.value || c.innerText || '').trim() : null;
      if (v !== null && v === want) return i;
    }
    return null;
  }, [id, text] as [string, string]).catch(() => null);
}

async function cellText(app: App, row: string, col: Col): Promise<string> {
  const id = await colId(app, col);
  if (!id) return '';
  return app.page.evaluate(([r, c]) => {
    const cell = [...document.querySelectorAll(`[role=row][row-index="${r}"] [col-id="${c}"]`)].pop() as HTMLElement | undefined;
    if (!cell) return '';
    const inp = cell.querySelector('input') as HTMLInputElement | null;
    return ((inp ? inp.value : '') || cell.innerText || '').trim();
  }, [row, id] as [string, string]).catch(() => '');
}

/** Type `value` in column `col` of row `row`, then Enter. */
async function typeCell(app: App, row: string, col: Col, value: string): Promise<void> {
  const id = await colId(app, col);
  if (!app.failed) expect(id, `the window has a '${COLS[col].source}' column`).toBeTruthy();
  const cell = `xpath=(//div[@role="row"][@row-index="${row}"]//div[@col-id="${id}"])[last()]`;
  await app.click(cell, { note: `${col} cell` });
  await app.sleep(0.8);
  const editor = `#txt-${id}-${row}`;
  const hasEditor = !app.failed && await app.page.locator(editor).first().isVisible().catch(() => false);
  const tgt = hasEditor ? { target: editor } : {};
  await app.press('Control+a', tgt);
  for (const ch of value) await app.press(ch, { ...tgt, note: `${col} = ${value}` });
  await app.press('Enter', tgt);
  await app.sleep(1.5);
}

/** Esc without saving (every window), back to the dashboard. */
async function leaveWithoutSaving(app: App): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await app.press('Escape', { optional: true, note: 'Esc without saving' });
    await app.sleep(1.5);
    await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Don\'t Save" or normalize-space()="No"]',
      { optional: true, insideModal: true, ifText: 'Save Changes', note: "'Save Changes ?' Don't Save" });
    await app.click('#btnYes', { optional: true, insideModal: true, unlessText: 'Save Changes', note: 'Leave without saving: Yes (when asked)' });
    await app.sleep(1);
  }
  await os.home(app);
}
