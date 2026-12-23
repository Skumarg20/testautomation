// TC_GARM_100: Physical stock by scanning variant barcodes counts +1 per scan on that variant   (P2)
// Source: test-cases/trades/trade_garment.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: the QA Garment variants of QA_Shirt from config/qa_data.json 'QA Garment': B1 = 11110001 (S / Black) and
//   B2 = 11110002 (M / Red). Nothing is saved (Esc without saving), so no data is made.
// Settings: Parameters wise Inventory = Yes is ensured (fixture puts it back). 'Barcode Required = Parameter wise' and
//   'Barcode Numbering Style = Automatic' belong to Barcode Management (one-way): NOT checked or touched here; the scan
//   itself shows whether parameter barcodes are on (an unknown-barcode alert fails the test).
// Screens: Stock Management > Physical Stock was never recorded live. From the code (code KB, physical-stock-and-stock-
//   transfer.md 3.3; physicalstock.transaction.component.ts getParameterBarcodeData): with parameter barcodes each scan
//   POSTs GetBatchByBarCode and adds +1 to the physical (actual) qty of the matching variant row; the next scan goes to the
//   Barcode cell of the next empty row. Columns: Barcode, Product, As per actual = unitToEnteredValue.
//   TODO live: the variant row is found by its barcode or by its Size + Color text; its qty by the As per actual column.
// Destructive: no (nothing is saved).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as bc from '../../lib/barcodeSteps';

const B1 = { code: '11110001', size: 'S', color: 'Black' };
const B2 = { code: '11110002', size: 'M', color: 'Red' };
const STORE = '[formcontrolname="tmp_StoreName"]';

// ---------------------------------------------------------------- local steps: Physical Stock barcode scanning
type Row = { idx: string; text: string; barcode: string; actual: string };

/** Every row of the create form's grid (not a window's): row-index, whole text, Barcode and As per actual cells. */
async function rows(app: App): Promise<Row[]> {
  if (app.failed) return [];
  const out = await app.page.evaluate(() => {
    const res: Record<string, { text: string; barcode: string; actual: string }> = {};
    document.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('ngb-modal-window') || r.closest('.ag-header')) return;
      const k = r.getAttribute('row-index')!;
      const cell = (id: string) => {
        const c = r.querySelector(`[col-id="${id}"]`) as HTMLElement | null;
        if (!c) return '';
        const inp = c.querySelector('input') as HTMLInputElement | null;
        return ((inp ? inp.value : '') || c.innerText || '').trim();
      };
      const prev = res[k] || { text: '', barcode: '', actual: '' };
      res[k] = {
        text: `${prev.text} ${((r as HTMLElement).innerText || '').replace(/\s+/g, ' ')}`.trim(),
        barcode: prev.barcode || cell('Barcode'),
        actual: prev.actual || cell('unitToEnteredValue'),
      };
    });
    return Object.entries(res).map(([idx, v]) => ({ idx, ...v }));
  }).catch(() => [] as Row[]);
  const filled = out.filter((r) => r.text.replace(/[\s0.]/g, '').length > 0);
  await app.note(`Grid rows: ${JSON.stringify(filled).slice(0, 1200)}`);
  return filled;
}

/** Rows of variant `v` (its barcode, or its Size and Color, in the row). */
const rowsOf = (all: Row[], v: typeof B1): Row[] =>
  all.filter((r) => r.barcode === v.code || r.text.includes(v.code) || (new RegExp(`\\b${v.size}\\b`).test(r.text) && r.text.includes(v.color)));

/** Type `code` in the Barcode field (the open Barcode editor, else the Barcode cell of the first empty row) + Enter. */
async function scan(app: App, code: string): Promise<void> {
  const open = 'xpath=(//div[@col-id="Barcode"][not(ancestor::ngb-modal-window)]//input)[last()]';
  if (!app.failed && !(await app.page.locator(`${open} >> visible=true`).count().catch(() => 0))) {
    const all = await rows(app);
    const used = new Set(all.filter((r) => r.barcode || /\S/.test(r.actual)).map((r) => r.idx));
    let i = 0;
    while (used.has(String(i))) i++;
    const cell = `xpath=(//div[@role="row"][@row-index="${i}"][not(ancestor::ngb-modal-window)]//div[@col-id="Barcode"])[last()]`;
    await app.click(cell, { note: `Barcode cell of row ${i + 1}` });
    await app.sleep(0.6);
    if (!(await app.page.locator(`${open} >> visible=true`).count().catch(() => 0))) await app.dblclick(cell, { note: 'edit the Barcode cell' });
    await app.sleep(0.6);
  }
  await app.press('Control+a', { target: open });
  for (const ch of code) await app.press(ch, { target: open, note: `Barcode ${code}` });
  await app.press('Enter', { target: open, note: `scan ${code}` });
  await app.sleep(2.5);
}

test('Physical stock by scanning variant barcodes counts +1 per scan on that variant',
  { tag: ['@TC_GARM_100', '@p2', '@inventory', '@physical-stock', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_100', createsData: false });
  let t0 = 0;

  try {
    await test.step('1. Log in and open company QA Garment', async () => {
      await app.useCompany(bc.GARMENT);
      await app.ensureSetting('Parameters wise Inventory = Yes');
    });

    await test.step('2. Open Stock Management > Physical Stock, create new (Main Store)', async () => {
      await os.home(app);
      await app.openScreen('physical_stock', { note: 'Stock Management > Physical Stock' });
      await app.sleep(3);
      await app.press('F2', { note: '(+) Create (F2)' });
      await app.sleep(3);
      await app.select(STORE, 'Main Store', { note: 'Store: Main Store' });
      await app.sleep(1.5);
      await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][@col-id="Barcode"][not(ancestor::ngb-modal-window)]', { note: 'the grid has the Barcode field' });
      t0 = await bc.mark(app);
    });

    await test.step('3. In the Barcode field scan / type B1 and press Enter, three times', async () => {
      for (let i = 0; i < 3; i++) await scan(app, B1.code);
    });

    await test.step('4. Scan / type B2 and press Enter once', async () => {
      await scan(app, B2.code);
    });

    await test.step('5. Read the physical qty of each variant row', async () => {
      const said = await bc.said(app, t0);
      await app.note(`The app said during the scans: ${said || '(nothing)'}`);
      const all = await rows(app);
      await app.screenshot('TC_GARM_100');
      bc.guard(app);
      expect(said, 'no unknown-barcode alert for B1 / B2').not.toMatch(/not\s*found|not\s*available|invalid/i);
      const r1 = rowsOf(all, B1);
      const r2 = rowsOf(all, B2);
      expect(r1.length, 'No new rows for repeated scans: one S/Black row').toBe(1);
      expect(r2.length, 'one M/Red row').toBe(1);
      expect(os.num(r1[0]?.actual), 'S/Black physical qty 3 (+1 per scan)').toBe(3);
      expect(os.num(r2[0]?.actual), 'M/Red physical qty 1').toBe(1);
    });

    await test.step('6. Close with Esc without saving', async () => {
      for (let i = 0; i < 2; i++) {
        await app.press('Escape', { optional: true, note: 'Esc' });
        await app.sleep(1.5);
        await app.click('#btnYes', { optional: true, insideModal: true, note: 'Close without saving? Yes (when asked)' });
      }
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
    });
  }
});
