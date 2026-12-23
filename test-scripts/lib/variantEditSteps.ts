/**
 * Changing the variant rows of a SAVED purchase bill of a parameter item (QA Garment, QA_Shirt), and reading the
 * stock of every variant. New helpers for TC_GARM_047 / TC_GARM_048 (sheet 'Ashutosh Solanki Test Cases.xlsx',
 * tab 18-12-2026); the window itself is described in lib/variantSteps.ts (live 18-Dec-2026).
 *
 * Code (code-kb, newmarg-webangular20):
 *   - purchase.parameterinvetory.component.ts edit(Data) :679 fills the window of a saved line from its
 *     saleParameterizeDetails (rows not marked Delete);
 *   - deleterow(node) :812 asks a confirmation (AlertMsg.deleteConfirmation), removes the row and, on a bill being
 *     edited (sharedData.BillEdit), pushes it to deletedRowItems; transaction-flow.md 7g: an existing bill's removed
 *     row goes to the server with ActionType Delete, isDelete 1;
 *   - the Action column of the window holds the trash icon of each row (probe7_filled.png, 18-Dec-2026).
 */
import type { App } from './app';
import { VWIN, waitVariantWindow, readVariantRows } from './variantSteps';
import { num, home } from './outstandingSteps';

const vwinOpen = async (app: App) => app.page.locator(`xpath=${VWIN}`).first().isVisible().catch(() => false);

/**
 * Open bill (Modify): line `row` of `item` -> Enter: the variant window opens with the saved rows. The line's Qty
 * cell is tried first, then the Product cell; a 'Select Item' list (item change) is closed with Esc. Every try is
 * logged so the live run shows which one opened the window.
 */
export async function openLineVariants(app: App, row: number, item: string): Promise<void> {
  if (app.pendingFailure) return;
  // live 19-Dec-2026 (TC_GARM_047 run 1): click + Enter on the Qty / Product cell and double click + Enter did not open
  // it. Space is the key of SaleEditParameterInventory.onChangeinput (code-kb); typing in the Qty cell reopens the
  // window in a sale bill (sales/TC_GARM_065, passed) - the line qty itself cannot change that way (it stays the sum).
  const tries: [string, string, 'click' | 'dblclick', string][] = [
    ['quantity', 'Qty cell of the line: Enter', 'click', 'Enter'],
    ['quantity', 'Qty cell of the line: Space', 'click', 'Space'],
    ['itemLinkID', 'Product cell of the line: Enter', 'click', 'Enter'],
    ['quantity', 'Qty cell of the line: double click, Enter', 'dblclick', 'Enter'],
    ['quantity', 'Qty cell of the line: type a digit (reopens the window, as in a sale bill)', 'click', '1'],
  ];
  for (const [col, note, how, key] of tries) {
    if (await vwinOpen(app)) break;
    const sel = `xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`;
    if (how === 'click') await app.click(sel, { optional: true, note });
    else await app.dblclick(sel, { optional: true, note });
    await app.sleep(1);
    await app.press(key, { optional: true, note });
    await app.sleep(3);
    if (!(await vwinOpen(app)) && await app.page.locator('ngb-modal-window:has-text("Select Item")').count().catch(() => 0)) {
      await app.press('Escape', { note: "'Select Item' opened instead (the item is not changed): Esc" });
      await app.sleep(1.5);
    }
    const focus = await app.page.evaluate(() => (document.activeElement as HTMLElement | null)?.id || '').catch(() => '');
    await app.note(`${note}: variant window ${(await vwinOpen(app)) ? 'open' : 'not open'} (focus ${focus || '-'})`);
  }
  if (!(await vwinOpen(app))) {
    const dom = await app.page.evaluate((r) => {
      const a = document.activeElement as HTMLElement | null;
      const cells = [...document.querySelectorAll(`[row-index="${r}"] [col-id]`)].filter((c) => !c.closest('ngb-modal-window'))
        .map((c) => `${c.getAttribute('col-id')}=${((c as HTMLElement).innerText || '').trim().slice(0, 15)}`).slice(0, 25).join(' | ');
      const modals = [...document.querySelectorAll('ngb-modal-window')].map((m) => ((m as HTMLElement).innerText || '').replace(/\s+/g, ' ').slice(0, 80)).join(' || ');
      return `active <${a?.tagName} class=${String(a?.className || '').slice(0, 60)}>; line ${r}: ${cells}; modals: ${modals || '-'}`;
    }, row).catch((e) => String(e));
    await app.note(`Variant window did not open: ${dom}`);
    await app.screenshot('variant_window_not_opened');
  }
  await waitVariantWindow(app, item);
}

/**
 * Purchase Bill List (after lib/purchaseSteps.findBill): row of `inv` -> Modify (pencil, class 'edit'; purchase/
 * TC_CPUR_078). Live 19-Dec-2026 (TC_GARM_047 runs 1-2): the bill opened with Enter on the row (purchaseSteps.openBill)
 * took no key in its grid (no cell went into edit), so the sheet's 'Modify' is used.
 */
export async function modifyBill(app: App, inv: string): Promise<void> {
  const row = `(//div[@role="row"][.//div[@col-id="partyBillNo"][normalize-space(.)="${inv}" or normalize-space(.)=substring("${inv}", 1, 16)]])[1]`;
  await app.click(`xpath=${row}//div[@col-id="tmp_LedgerName"]`, { note: `Focus row ${inv}` });
  await app.sleep(1);
  await app.click(`xpath=${row}//button[contains(@class,"edit")]`, { note: 'Modify (pencil)' });
  await app.sleep(5);
  await app.assertValue('input[id^="txtentryNo"]', inv, { note: `Bill ${inv} is open for modify` });
}

/** row-index of the variant row whose Color and Size cells are `color` / `size` (-1 when there is none). */
export async function variantRowIndex(app: App, color: string, size: string): Promise<number> {
  return app.page.evaluate(([w, c, s]) => {
    const win = document.evaluate(w, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue as HTMLElement | null;
    if (!win) return -1;
    const heads: Record<string, string> = {};
    win.querySelectorAll('.ag-header-cell').forEach((h) => { heads[((h as HTMLElement).innerText || '').trim().toLowerCase()] = h.getAttribute('col-id') || ''; });
    const t = (r: Element, head: string) => ((r.querySelector(`[col-id="${heads[head]}"]`) as HTMLElement | null)?.innerText || '').trim();
    for (const r of [...win.querySelectorAll('.ag-row[row-index]')]) {
      if (r.closest('.ag-floating-bottom, .ag-floating-top') || r.classList.contains('ag-row-pinned')) continue;
      if (t(r, 'color').toLowerCase() === c.toLowerCase() && t(r, 'size').toLowerCase() === s.toLowerCase()) return Number(r.getAttribute('row-index'));
    }
    return -1;
  }, [VWIN, color, size] as const).catch(() => -1);
}

async function colIdOf(app: App, head: string): Promise<string> {
  return app.page.evaluate(([w, h]) => {
    const win = document.evaluate(w, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue as HTMLElement | null;
    const cell = [...(win?.querySelectorAll('.ag-header-cell') ?? [])].find((c) => (c as HTMLElement).innerText.trim().toLowerCase() === h.toLowerCase());
    return cell?.getAttribute('col-id') ?? '';
  }, [VWIN, head] as const).catch(() => '');
}

/** The Qty of variant `color`/`size` in the open variant window becomes `qty` (double click, select all, type, Enter
 *  through the rest of the row so it is taken - lib/variantSteps commitRow, live 18-Dec-2026). */
export async function setVariantQty(app: App, color: string, size: string, qty: number): Promise<void> {
  if (app.pendingFailure) return;
  const r = await variantRowIndex(app, color, size);
  const id = await colIdOf(app, 'Qty');
  if (r < 0 || !id) {
    await app.assertVisible(`xpath=${VWIN}//div[@role="row"][contains(.,"${color}")][contains(.,"${size}")]`, { note: `variant row ${size}/${color} (row ${r}, Qty column '${id}')` });
    return;
  }
  await app.dblclick(`xpath=(${VWIN}//div[@row-index="${r}"]//div[@col-id="${id}"])[1]`, { insideModal: true, note: `${size}/${color}: Qty cell` });
  await app.sleep(0.8);
  await app.press('Control+a');
  await app.page.keyboard.type(String(qty), { delay: 60 });
  await app.note(`${size}/${color}: Qty ${qty}`);
  await app.press('Enter');
  await app.sleep(0.8);
  for (let i = 0; i < 8; i++) {
    const inRow = await app.page.evaluate((x) => {
      const a = document.activeElement as HTMLElement | null;
      return !!a && a.tagName === 'INPUT' && new RegExp(`-${x}$`).test(a.id || '');
    }, r).catch(() => false);
    if (!inRow) break;
    await app.press('Enter', { note: `${size}/${color}: Enter (to the end of the row)` });
    await app.sleep(0.6);
  }
}

/** Variant row `color`/`size` of the open variant window: trash icon (Action column) -> confirmation Yes. */
export async function deleteVariantRow(app: App, color: string, size: string): Promise<void> {
  if (app.pendingFailure) return;
  const r = await variantRowIndex(app, color, size);
  const id = await colIdOf(app, 'Action');
  await app.note(`${size}/${color}: row ${r}, Action column '${id}'`);
  const cell = `(${VWIN}//div[@row-index="${r}"]//div[@col-id="${id}"])[1]`;
  await app.click(`xpath=(${cell}//*[self::button or self::i or self::img or self::span or local-name()="svg"])[1] | ${cell}[not(.//*[self::button or self::i or self::img or self::span or local-name()="svg"])]`,
    { insideModal: true, note: `${size}/${color}: Action - delete (trash icon)` });
  await app.sleep(1.5);
  // deleterow(): AlertMsg.deleteConfirmation
  await app.click('xpath=(//ngb-modal-window//button[@id="btnYes" or normalize-space()="Yes" or normalize-space()="YES"])[last()]', { insideModal: true, note: 'Delete confirmation: Yes' });
  await app.sleep(1.5);
}

/** Variant rows of the open window by 'Size/Color': summed Qty. */
export async function variantQtys(app: App): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  for (const r of await readVariantRows(app)) {
    if (!r.Qty) continue;
    const k = `${r.Size ?? ''}/${r.Color ?? ''}`;
    out[k] = (out[k] ?? 0) + num(r.Qty);
  }
  await app.note(`Variant window rows: ${JSON.stringify(out)}`);
  return out;
}

/**
 * Stock of every variant of `item` by 'Size/Color' (all barcodes / designs summed), read in a new sale bill's
 * variant list - the steps of purchase/TC_GARM_044 variants() (passed live 18-Dec-2026): tmp_barcode cell -> Enter ->
 * Select Item -> item -> 'Show All Parameter'; col-ids paramPredefineConfigLinkid2text = Color,
 * paramPredefineConfigLinkid3text = Size, balanceQty. The sale bill is left unsaved.
 */
export async function variantStock(app: App, item: string): Promise<Record<string, number>> {
  await home(app);
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close the party list (walk-in bill)' });
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]', { note: 'Barcode cell of line 1' });
  await app.press('Enter');
  await app.waitText('Select Item');
  await app.sleep(2);
  await app.fill('input#searchItems', item, { insideModal: true });
  await app.sleep(2);
  await app.assertVisible(`xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="${item}"]`);
  await app.press('Enter', { note: `Enter on ${item} opens its variant list` });
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  const rows = (await app.page.evaluate(() => {
    const out: { color: string; size: string; qty: string }[] = [];
    const t = (r: Element, c: string) => ((r.querySelector(`[col-id="${c}"]`) as HTMLElement | null)?.innerText || '').trim();
    document.querySelectorAll('ngb-modal-window [role=row][row-index]').forEach((r) => {
      if (t(r, 'BarCode')) out.push({ color: t(r, 'paramPredefineConfigLinkid2text'), size: t(r, 'paramPredefineConfigLinkid3text'), qty: t(r, 'balanceQty') });
    });
    return out;
  }).catch(() => [])) as { color: string; size: string; qty: string }[];
  const stock: Record<string, number> = {};
  for (const r of rows) stock[`${r.size}/${r.color}`] = (stock[`${r.size}/${r.color}`] ?? 0) + num(r.qty);
  await app.note(`${item} stock by Size/Color: ${JSON.stringify(stock)}`);
  await home(app);
  return stock;
}

/** Qty cell of bill line `row` as a number. */
export async function lineQty(app: App, row: number): Promise<number> {
  const v = await app.readValue(`xpath=(//div[@row-index="${row}"]//div[@col-id="quantity"])[1]`, `lineQty${row}`, { note: `Qty of line ${row + 1}` });
  return num(v);
}
