// TC_CMAS_204: Opening stock row with empty batch name is refused for a batch-wise item   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Chemist (sheet: QA Chemist or QA Pharma Distribution, batch-wise items).
// Test data: item QA_Item_GST12 (sheet) - made by lib/testData ensureItem when the company does not have it (no stock needed).
// Screens: Master > Opening Balance > Stock > Store List > Main Store > item > batch grid, the proven path of
// sales/TC_MCAU_047 (passed); the batch grid's columns are found by their header text (Batch / Qty / M.R.P / Purchase Rate)
// as masters/TC_CHEM_031 does - their col-ids are in no source.
// Rule (BLL margerpbll/StockOpeningBalances.cs:96-113): an empty batchName is refused unless Isparameter == 1.
// QUESTION: the message text is UNVERIFIED (sheet): the refusal is proven by "no success message" and "no opening row added"
// (the batch grid's rows are counted before and after, the grid opened again); the message itself is logged.
// Destructive: nothing is saved when the app refuses the row (the case's expectation).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { ensureItem } from '../../lib/testData';
import { getToasts } from '../../lib/safety';

const COMPANY = 'QA Chemist';
const ITEM = 'QA_Item_GST12';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const COLS = {
  batch: /^batch/i,
  qty: /qty|quantity/i,
  mrp: /^m\.?\s*r\.?\s*p/i,
  prate: /^pur(chase)?\.?\s*rate|^p\.?\s*rate/i,
};
type Col = keyof typeof COLS;

test('Opening stock row with empty batch name is refused for a batch-wise item → Opening Balance > Stock, Main Store, QA_Item_GST12 → Batch empty, Qty 5, MRP and rate → Save → refused, no opening row added',
  { tag: ['@TC_CMAS_204', '@p2', '@inventory', '@opening-stock'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_204', createsData: true });
  let rows0 = -1;
  let row = '0';
  let mark = 0;
  let said = '';

  try {
    await test.step('Precondition: QA Chemist; batch-wise item QA_Item_GST12 (created when missing)', async () => {
      await app.useCompany(COMPANY);
      await ensureItem(app, ITEM);
    });

    await test.step('1. Open Master > Opening Balance > Stock, select Main Store, Enter', async () => {
      await os.home(app);
      await app.openScreen('opening_stock', { note: 'Master > Opening Balance > Stock' });
      await app.sleep(2);
      await app.click('xpath=//*[normalize-space(text())="Main Store"]', { note: "'Store List': Main Store" });
      await app.press('Enter');
      await app.sleep(2);
    });

    await test.step('2. Select QA_Item_GST12, Enter', async () => {
      await app.waitText(ITEM);
      await app.click(`xpath=//*[normalize-space(text())="${ITEM}"]`, { note: ITEM });
      await app.press('Enter');
      await app.sleep(3);
      await app.assertVisible('xpath=//*[contains(@class,"ag-header-cell")][starts-with(normalize-space(.),"Batch")]', { note: 'the batch grid is open (batch-wise item)' });
      rows0 = await batchRows(app);
      await app.note(`opening rows with a batch before: ${rows0}`);
      halt(app);
      expect(rows0, 'the stored batch rows of the grid can be counted (Batch column found)').toBeGreaterThanOrEqual(0);
    });

    await test.step('3. Leave Batch No. empty; Opening Qty 5, MRP and rate filled', async () => {
      const r = await newRow(app);
      halt(app);
      expect(r, 'a new (empty) row in the batch grid').not.toBeNull();
      row = r ?? '0';
      mark = (await getToasts(app.page)).length;
      // Batch No. is not typed (left empty)
      await typeCell(app, row, 'qty', '5');
      await typeCell(app, row, 'mrp', '100');
      await typeCell(app, row, 'prate', '70');
    });

    await test.step('4. Save', async () => {
      await app.click('xpath=//button[contains(normalize-space(.),"Save")] >> visible=true >> nth=-1', { note: 'Save' });
      await app.sleep(3);
      said = await messages(app, mark);
      await app.note(`messages: ${said}`);
      await app.screenshot('TC_CMAS_204');
      halt(app);
      expect(said, 'Save refused: no success message').not.toMatch(/success/i);
      await closeAlert(app);
      await leaveWithoutSaving(app);
    });

    await test.step('Check: no opening row is added (the batch grid opened again)', async () => {
      await os.home(app);
      await app.openScreen('opening_stock', { note: 'Master > Opening Balance > Stock' });
      await app.sleep(2);
      await app.click('xpath=//*[normalize-space(text())="Main Store"]', { note: "'Store List': Main Store" });
      await app.press('Enter');
      await app.sleep(2);
      await app.waitText(ITEM);
      await app.click(`xpath=//*[normalize-space(text())="${ITEM}"]`, { note: ITEM });
      await app.press('Enter');
      await app.sleep(3);
      const rows1 = await batchRows(app);
      const emptyBatchWith5 = await emptyBatchRowWithQty(app, '5');
      await app.note(`opening rows with a batch after: ${rows1}; row with empty batch and qty 5: ${emptyBatchWith5}`);
      halt(app);
      expect(rows1, 'no opening row is added').toBe(rows0);
      expect(emptyBatchWith5, 'no row with an empty batch and qty 5 is stored').toBe(false);
      await leaveWithoutSaving(app);
    });
  } finally {
    await app.cleanup(async () => {
      await leaveWithoutSaving(app);
    });
  }
});

// ------------------------------------------------------------------------------------------------ local steps (batch grid, as TC_CHEM_031)

/** col-id of the batch grid column whose header matches the column's pattern ('' when there is none). */
async function colId(app: App, col: Col): Promise<string> {
  if (app.failed) return '';
  return app.page.evaluate(([src]) => {
    const re = new RegExp(src, 'i');
    const wins = [...document.querySelectorAll('ngb-modal-window')].filter((e) => (e as HTMLElement).getClientRects().length);
    const root: ParentNode = wins.length ? wins[wins.length - 1] : document;
    const h = [...root.querySelectorAll('.ag-header-cell[col-id]')].find((x) => re.test(((x as HTMLElement).innerText || '').trim()));
    return h ? h.getAttribute('col-id') || '' : '';
  }, [COLS[col].source] as [string]).catch(() => '');
}

/** Rows of the batch grid whose Batch cell has a name (the stored opening batches). */
async function batchRows(app: App): Promise<number> {
  const b = await colId(app, 'batch');
  if (!b) return -1;
  return app.page.evaluate(([id]) => {
    const wins = [...document.querySelectorAll('ngb-modal-window')].filter((e) => (e as HTMLElement).getClientRects().length);
    const root: ParentNode = wins.length ? wins[wins.length - 1] : document;
    const idx = [...new Set([...root.querySelectorAll('[role=row][row-index]')].map((r) => r.getAttribute('row-index')))];
    return idx.filter((i) => {
      const c = root.querySelector(`[role=row][row-index="${i}"] [col-id="${id}"]`) as HTMLElement | null;
      return c && (c.innerText || '').trim();
    }).length;
  }, [b] as [string]).catch(() => -1);
}

/** Is there a row with an empty Batch cell and Qty `qty`? */
async function emptyBatchRowWithQty(app: App, qty: string): Promise<boolean> {
  const b = await colId(app, 'batch');
  const q = await colId(app, 'qty');
  if (!b || !q) return false;
  return app.page.evaluate(([bid, qid, want]) => {
    const wins = [...document.querySelectorAll('ngb-modal-window')].filter((e) => (e as HTMLElement).getClientRects().length);
    const root: ParentNode = wins.length ? wins[wins.length - 1] : document;
    const idx = [...new Set([...root.querySelectorAll('[role=row][row-index]')].map((r) => r.getAttribute('row-index')))];
    return idx.some((i) => {
      const bc = root.querySelector(`[role=row][row-index="${i}"] [col-id="${bid}"]`) as HTMLElement | null;
      const qc = root.querySelector(`[role=row][row-index="${i}"] [col-id="${qid}"]`) as HTMLElement | null;
      return bc && qc && !(bc.innerText || '').trim() && parseFloat((qc.innerText || '').replace(/,/g, '')) === parseFloat(want);
    });
  }, [b, q, qty] as [string, string, string]).catch(() => false);
}

/** row-index of the first row whose Batch cell is empty (the row for a new batch); null when there is none. */
async function newRow(app: App): Promise<string | null> {
  const b = await colId(app, 'batch');
  if (!b) return null;
  return app.page.evaluate(([id]) => {
    const wins = [...document.querySelectorAll('ngb-modal-window')].filter((e) => (e as HTMLElement).getClientRects().length);
    const root: ParentNode = wins.length ? wins[wins.length - 1] : document;
    const idx = [...new Set([...root.querySelectorAll('[role=row][row-index]')].map((r) => r.getAttribute('row-index')))];
    for (const i of idx) {
      const c = root.querySelector(`[role=row][row-index="${i}"] [col-id="${id}"]`) as HTMLElement | null;
      if (c && !(c.innerText || '').trim() && !((c.querySelector('input') as HTMLInputElement | null)?.value || '').trim()) return i;
    }
    return null;
  }, [b] as [string]).catch(() => null);
}

/** Type `value` in column `col` of row `row`, then Enter. */
async function typeCell(app: App, row: string, col: Col, value: string): Promise<void> {
  const id = await colId(app, col);
  if (!app.failed) expect(id, `the batch grid has a '${COLS[col].source}' column`).toBeTruthy();
  const cell = `xpath=(//div[@role="row"][@row-index="${row}"]//div[@col-id="${id}"])[last()]`;
  await app.click(cell, { note: `${col} cell of the new row` });
  await app.sleep(0.8);
  const editor = `#txt-${id}-${row}`;
  const hasEditor = !app.failed && await app.page.locator(editor).first().isVisible().catch(() => false);
  const tgt = hasEditor ? { target: editor } : {};
  await app.press('Control+a', tgt);
  for (const ch of value) await app.press(ch, { ...tgt, note: `${col} = ${value}` });
  await app.press('Enter', tgt);
  await app.sleep(1.5);
}

/** Every message since `mark`: toasts, open windows (alerts) and error texts on the screen. */
async function messages(app: App, mark: number): Promise<string> {
  const toasts = (await getToasts(app.page)).slice(mark).map((t) => String(t.t ?? '')).join(' | ');
  const wins = await app.page.evaluate(() => [...document.querySelectorAll('ngb-modal-window, .modal.show, .swal2-popup, .invalid-feedback, .text-danger, .error')]
    .filter((e) => (e as HTMLElement).getClientRects().length && !(e as HTMLElement).querySelector('.ag-root'))
    .map((e) => ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean).join(' | ')).catch(() => '');
  return `${toasts} | ${wins}`;
}

async function closeAlert(app: App): Promise<void> {
  await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Yes" or @id="btnOk"]',
    { insideModal: true, optional: true, note: 'Close the alert' });
  await app.sleep(1);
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
