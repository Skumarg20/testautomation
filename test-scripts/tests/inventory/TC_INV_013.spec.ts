// TC_INV_013: Barcode icon in the Item List row   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Garment (sheet). Data: QA_Shirt and its variant barcodes (11110001-11110008, backend/config/qa_data.json).
// "Print Qty = stock": the stock of every variant is read from the app itself first (the variant list of a new, unsaved
// sale bill, lib/barcodeSteps.variantStock as reports/TC_GARM_106, passed); each listed barcode's Print Qty must equal it.
// Screens: lib/barcodeSteps.fromItemList (row icon button.print -> 'Barcode Printing' window), gridRows, pressPrint,
// formatOpen / formats; e2e_specs/barcode-generation-scanning.md. Nothing is printed (Esc Close only).
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as bs from '../../lib/barcodeSteps';

const CODE = '11110005';
const MODAL = 'ngb-modal-window';
const WIN = `(//${MODAL}[contains(.,"Barcode Printing")])[last()]`;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Barcode icon in the Item List row → QA Garment → Item List, QA_Shirt row barcode icon → "Barcode Printing" window (Close, P Print, Clear Qty; Product / Packing / Barcode / Print Qty) lists the variant barcodes with Print Qty = stock → P Print opens "Print Barcode" (Select Format, F Preview) → Esc Close, Close',
  { tag: ['@TC_INV_013', '@p2', '@inventory', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_013', createsData: false });
  let stock: Record<string, number> = {};

  try {
    await app.useCompany(bs.GARMENT);
    stock = await bs.variantStock(app, bs.SHIRT);
    halt(app);
    expect(Object.keys(stock).some((k) => k.includes(CODE)), `QA_Shirt has the variant ${CODE} (precondition)`).toBe(true);

    await test.step('1-3. Open Master > Inventory Master > Item; search QA_Shirt and click its row; click the third button of the row (barcode icon, after Edit/F3 and Delete)', async () => {
      await bs.fromItemList(app, bs.SHIRT);
    });

    await test.step('4. Read the "Barcode Printing" window grid', async () => {
      for (const b of ['Close', 'P Print', 'Clear Qty']) {
        await app.assertVisible(`xpath=${WIN}//button[normalize-space()="${b}"]`, { note: `button ${b}` });
      }
      for (const h of ['Product', 'Packing', 'Barcode', 'Print Qty']) {
        await app.assertVisible(`xpath=${WIN}//div[contains(@class,"ag-header-cell")][normalize-space()="${h}"]`, { note: `column ${h}` });
      }
      const rows = await bs.gridRows(app);
      const shirt = rows.filter((r) => bs.col(r, 'Product') === bs.SHIRT);
      expect(shirt.some((r) => bs.col(r, 'Barcode').includes(CODE)), `the grid lists the QA_Shirt variant barcodes (e.g. ${CODE})`).toBe(true);
      for (const r of shirt) {
        const code = bs.col(r, 'Barcode');
        const key = Object.keys(stock).find((k) => k === code || (code && k.includes(code)) || (k && code.includes(k)));
        expect(key, `barcode ${code} is a QA_Shirt variant with a known stock`).toBeTruthy();
        expect(bs.printQty(r), `Print Qty of ${code} = its stock ${stock[key!]}`).toBe(stock[key!]);
      }
    });

    await test.step('5. Click "P Print", look at the format window, press "Esc Close", then Close', async () => {
      await bs.pressPrint(app);
      await app.waitText('Print Barcode');
      halt(app);
      expect(await bs.formatOpen(app), 'P Print opens the "Print Barcode" format window').toBe(true);
      const f = await bs.formats(app);
      expect(f.options.length, 'Select Format offers formats').toBeGreaterThan(0);
      await app.assertVisible(`xpath=(//${MODAL}[contains(.,"Print Barcode")])[last()]//button[normalize-space()="F Preview"]`, { note: 'F Preview' });
      await app.click(`xpath=(//${MODAL}[contains(.,"Print Barcode")])[last()]//button[normalize-space()="Esc Close"]`, { insideModal: true, note: 'Esc Close (never Print)' });
      await app.sleep(1.5);
      halt(app);
      expect(await bs.formatOpen(app), 'nothing is printed: the format window is closed').toBe(false);
      await app.click(`xpath=${WIN}//button[normalize-space()="Close"]`, { insideModal: true, note: 'Close' });
      await app.sleep(1.5);
    });
  } finally {
    await app.cleanup(async () => {
      await bs.closeWindows(app);
      await bs.home(app);
    });
  }
});
