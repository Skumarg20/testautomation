// TC_GARM_101: Physical stock - unknown barcode scan is rejected   (P3)
// Source: test-cases/trades/trade_garment.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none (the unknown code 99999999 of the sheet; nothing is saved).
// Settings: Parameters wise Inventory = Yes is ensured (fixture puts it back). 'Barcode Required = Parameter wise' and
//   'Barcode Numbering Style = Automatic' belong to Barcode Management (one-way): NOT checked or touched here.
// Screens: Stock Management > Physical Stock was never recorded live (selectors from the code, see TC_GARM_100). Code
//   (physicalstock.transaction.component.ts getParameterBarcodeData notFound): alert '<barcode> ' + AlertMsg.InvalidBarcode,
//   i.e. '99999999 not Found.' (AlertMsg.InvalidBarcode = 'not Found.', 09-inventory-barcode-batch-serial.md K13).
// QUESTION: the sheet asks to record the exact text (sale says 'Barcode Not Available', purchase '<caption> not Found.');
//   the check accepts either wording (not found / not available / invalid) and logs the text.
// Destructive: no (nothing is saved).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as bc from '../../lib/barcodeSteps';

const UNKNOWN = '99999999';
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

test('Physical stock - unknown barcode scan is rejected',
  { tag: ['@TC_GARM_101', '@p3', '@inventory', '@physical-stock', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_101', createsData: false });
  let t0 = 0;
  let said = '';

  try {
    await test.step('1. Log in and open company QA Garment', async () => {
      await app.useCompany(bc.GARMENT);
      await app.ensureSetting('Parameters wise Inventory = Yes');
    });

    await test.step('2. Open Stock Management > Physical Stock, create new', async () => {
      await os.home(app);
      await app.openScreen('physical_stock', { note: 'Stock Management > Physical Stock' });
      await app.sleep(3);
      await app.press('F2', { note: '(+) Create (F2)' });
      await app.sleep(3);
      await app.assertVisible(STORE, { note: 'Create form: Store box' });
      await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][@col-id="Barcode"][not(ancestor::ngb-modal-window)]', { note: 'the grid has the Barcode field' });
      t0 = await bc.mark(app);
    });

    await test.step('3. In the Barcode field type 99999999 and press Enter', async () => {
      await scan(app, UNKNOWN);
    });

    await test.step('4. Read the alert', async () => {
      said = await bc.said(app, t0);
      await app.note(`Alert text (record): ${said || '(nothing)'}`);
      await app.screenshot('TC_GARM_101');
      if (!app.failed) expect(said, 'an invalid-barcode alert is shown').toMatch(/not\s*found|not\s*available|invalid/i);
      await bc.okAlert(app);
      const all = await rows(app);
      if (!app.failed) expect(all.filter((r) => /\S/.test(r.actual) || (r.text.replace(new RegExp(UNKNOWN, 'g'), '').replace(/[\s0.]/g, '').length > 0)).length,
        'No row is added (no item row in the grid)').toBe(0);
    });

    await test.step('5. Close with Esc without saving', async () => {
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
