/**
 * The purchase variant window of a parameter item (QA Garment, QA_Shirt). Live 18-Dec-2026 (probe P7, TC_GARM_040 run):
 *   - after picking the item in 'Select Item', a window titled with the ITEM NAME opens (not 'Selected Product');
 *   - it is an ag-grid: BarCode | paramPredefineConfig1..n (QA_Garment: Design, Color, Size) | qty | free | purchaseRate |
 *     mrp | saleRate | discount1 | cost | amount | Action; row 0 comes with a barcode and the item's rates;
 *   - double-click a cell to edit: the parameter cells are text boxes #paramPredefineConfig<n>-<row> (typing 'Black' / 'S'
 *     is taken for the predefined Color / Size), the numbers #txt-qty-<row>, #txt-free-<row>, ...; Enter moves to the
 *     next cell;
 *   - buttons: #btClose (Esc Close) and #btnSave (F10 Save).
 */
import type { App } from './app';

export const VWIN = '(//ngb-modal-window[.//div[@col-id="paramPredefineConfig1"]])[last()]';

export interface VariantRow { design?: string; color?: string; size?: string; qty: number; free?: number; rate?: number; mrp?: number }

/** Waits for the variant window of `item` (titled with the item name). */
export async function waitVariantWindow(app: App, item: string): Promise<void> {
  await app.waitText(item, { note: `variant window of ${item}` });
  await app.assertVisible(`xpath=${VWIN}`, { note: 'variant grid (Barcode, parameters, Qty, Free, P.Rate, MRP ...)' });
  await app.sleep(1);
}

/** col-id of the variant grid column headed `head` (e.g. 'Color'). */
async function colId(app: App, head: string): Promise<string> {
  return app.page.evaluate(([w, h]) => {
    const win = document.evaluate(w, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue as HTMLElement | null;
    const cell = [...(win?.querySelectorAll('.ag-header-cell') ?? [])].find((c) => (c as HTMLElement).innerText.trim().toLowerCase() === h.toLowerCase());
    return cell?.getAttribute('col-id') ?? '';
  }, [VWIN, head] as const);
}

/** Types `value` into the cell `head` of row `row` (double-click opens its box). */
async function cell(app: App, row: number, head: string, value: string | number): Promise<void> {
  let id = await colId(app, head);
  // The opening-stock variant window (Create Item > Opening) heads its quantity 'Opening Qty.' (live 25-Dec, TC_GARM_034).
  if (!id && head === 'Qty') id = await colId(app, 'Opening Qty.');
  if (!id) throw new Error(`variant window has no column '${head}'`);
  await app.dblclick(`xpath=(${VWIN}//div[@row-index="${row}"]//div[@col-id="${id}"])[1]`, { insideModal: true, note: `Row ${row + 1}: ${head}` });
  await app.sleep(0.8);
  await app.press('Control+a');
  await app.page.keyboard.type(String(value), { delay: 60 });
  await app.note(`Row ${row + 1}: ${head} ${value}`);
  await app.press('Enter');
  await app.sleep(0.8);
}

/** Enter through the rest of row `row` until the focus leaves it: the row is taken (Cost / Amount worked out).
 *  Live 18-Dec-2026 (TC_GARM_044 run 1): a row left in edit mode at F10 Save was not saved (no Amount, no barcode). */
async function commitRow(app: App, row: number): Promise<void> {
  const inRow = async () => app.page.evaluate((r) => {
    const a = document.activeElement as HTMLElement | null;
    return !!a && a.tagName === 'INPUT' && new RegExp(`-${r}$`).test(a.id || '');
  }, row).catch(() => false);
  for (let i = 0; i < 8 && (await inRow()); i++) {
    await app.press('Enter', { note: `Row ${row + 1}: Enter (to the end of the row)` });
    await app.sleep(0.6);
  }
  const amount = (await readVariantRows(app))[row]?.Amount ?? '';
  await app.note(`Row ${row + 1} taken: Amount ${amount || '(none)'}`);
}

/** Fills the variant rows (Design / Color / Size, Qty, Free, P.Rate, MRP). */
export async function variantRows(app: App, rows: VariantRow[], first = 0): Promise<void> {
  for (let i = 0; i < rows.length; i++) {
    const v = rows[i];
    const r = first + i;
    if (v.design !== undefined) await cell(app, r, 'Design', v.design);
    if (v.color !== undefined) await cell(app, r, 'Color', v.color);
    if (v.size !== undefined) await cell(app, r, 'Size', v.size);
    await cell(app, r, 'Qty', v.qty);
    if (v.free !== undefined) await cell(app, r, 'Free', v.free);
    if (v.rate !== undefined) await cell(app, r, 'P.Rate', v.rate);
    if (v.mrp !== undefined) await cell(app, r, 'MRP', v.mrp);
    await commitRow(app, r);
  }
  await app.note(`Variant rows: ${JSON.stringify(await readVariantRows(app))}`);
}

/** The filled rows of the variant window: cell texts by header. */
export async function readVariantRows(app: App): Promise<Record<string, string>[]> {
  return app.page.evaluate((w) => {
    const win = document.evaluate(w, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue as HTMLElement | null;
    if (!win) return [];
    const heads: Record<string, string> = {};
    win.querySelectorAll('.ag-header-cell').forEach((h) => { heads[h.getAttribute('col-id') || ''] = (h as HTMLElement).innerText.trim(); });
    const byRow: Record<string, Record<string, string>> = {};
    win.querySelectorAll('.ag-row[row-index]').forEach((r) => {
      // the 'Total' footer is a pinned row with row-index 0 as well (live 18-Dec-2026): never part of the rows
      if (r.closest('.ag-floating-bottom, .ag-floating-top') || r.classList.contains('ag-row-pinned')) return;
      if (((r.querySelector('[col-id="BarCode"]') as HTMLElement | null)?.innerText || '').trim() === 'Total') return;
      const k = r.getAttribute('row-index')!;
      r.querySelectorAll('[col-id]').forEach((c) => {
        const t = ((c as HTMLElement).innerText || (c.querySelector('input') as HTMLInputElement | null)?.value || '').trim();
        if (t) (byRow[k] = byRow[k] || {})[heads[c.getAttribute('col-id') || ''] || c.getAttribute('col-id') || ''] = t;
      });
    });
    return Object.keys(byRow).sort((a, b) => +a - +b).map((k) => byRow[k]).filter((r) => r.Qty || r.Design || r.Color || r.Size);
  }, VWIN).catch(() => []);
}

/** F10 Save of the variant window; the window closes. */
export async function variantOk(app: App): Promise<void> {
  await app.click(`xpath=${VWIN}//button[@id="btnSave"]`, { insideModal: true, note: 'Variant window: F10 Save' });
  await app.sleep(2);
  await app.assertNotVisible(`xpath=${VWIN}`, { note: 'the variant window closes' });
}
