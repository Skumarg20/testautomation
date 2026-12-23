// TC_INV_011: Print Barcode, Item Wise, select item, Ok, Print   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Garment (sheet). Data: QA_Shirt variant barcode 11110005 (purchase QA-SH2, backend/config/qa_data.json).
// "Print Qty (= stock)": the stock is read from the app itself first: the variant list of a new, unsaved sale bill
// (lib/barcodeSteps.variantStock, the steps of reports/TC_GARM_106, passed); Print Qty must equal it.
// Screens: lib/barcodeSteps (Print Barcode /report/printbarcode 'Barcode Printing', select#Type, picker, grid by header,
// 'P Print', format window 'Print Barcode' with F Preview / Esc Close / P Print); e2e_specs/barcode-generation-scanning.md.
// TODO live: the picker's "Search By" select (taken as the first select of the Select Item window).
// QUESTION: the spec saw the Item Wise grid stay empty for a stock-less item; QA_Shirt has stock.
// Nothing is printed: the format window's Print is never pressed (Esc Close only).
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as bs from '../../lib/barcodeSteps';

const CODE = '11110005';
const MODAL = 'ngb-modal-window';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Print Barcode, Item Wise, select item, Ok, Print → QA Garment → Item Wise, Search By Barcode 11110005 lists only QA_Shirt → grid QA_Shirt / 11110005 / Print Qty = stock → P Print opens "Print Barcode" (Select Format, F Preview, Esc Close, P Print) → Esc Close',
  { tag: ['@TC_INV_011', '@p2', '@inventory', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_011', createsData: false });
  let stock = 0;

  try {
    await app.useCompany(bs.GARMENT);
    const all = await bs.variantStock(app, bs.SHIRT);
    halt(app);
    const key = Object.keys(all).find((k) => k.includes(CODE));
    expect(key, `the variant ${CODE} of QA_Shirt is in stock data`).toBeTruthy();
    stock = all[key!];
    expect(stock, `QA_Shirt ${CODE} has stock (precondition)`).toBeGreaterThan(0);

    await test.step('1. Click the top search box ("Type to search"), type print barcode and choose "Print Barcode" (menu: Report > Accounts Report > Misc. Report > Print Barcode)', async () => {
      await bs.openPrintBarcode(app);
    });

    await test.step('2. The "Barcode Printing" screen opens (store Main Store; buttons P Print, F9 Clear, Clear Qty)', async () => {
      await app.assertText('Barcode Printing');
      await app.assertText('Main Store');
      await app.assertVisible('xpath=//button[normalize-space()="P Print"]', { note: 'P Print' });
      await app.assertVisible('xpath=//button[normalize-space()="F9 Clear"]', { note: 'F9 Clear' });
      await app.assertVisible('xpath=//button[normalize-space()="Clear Qty"]', { note: 'Clear Qty' });
    });

    await test.step('3. In Print Criteria select "Item Wise"; the "Select Item" window opens', async () => {
      await bs.criteria(app, 'Item Wise');
      await app.waitText('Select Item');
      await app.sleep(2);
    });

    await test.step('4. In Search By select Barcode and type 11110005', async () => {
      await app.select(`xpath=(//${MODAL}//select)[1]`, 'Barcode', { insideModal: true, note: 'Search By = Barcode (TODO live)' });
      await app.sleep(1);
      await app.fill(`xpath=(//${MODAL}//input[@id="searchItems" or @type="search" or @id="SearchBox" or contains(@placeholder,"earch")])[1]`, CODE, { insideModal: true, note: `Search ${CODE}` });
      await app.sleep(3);
      halt(app);
      const products = await app.page.evaluate(() => {
        const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => (e as HTMLElement).getClientRects().length).pop();
        return [...(m?.querySelectorAll('[role=row][row-index] [col-id="Product"]') ?? [])].map((c) => ((c as HTMLElement).innerText || '').trim()).filter(Boolean);
      });
      await app.note(`Select Item lists: ${JSON.stringify(products)}`);
      expect([...new Set(products)], 'Select Item lists only the item with barcode 11110005').toEqual([bs.SHIRT]);
    });

    await test.step('5. Tick the QA_Shirt row and click Ok', async () => {
      const row = `xpath=(//${MODAL}//div[@role="row"][.//div[@col-id][normalize-space()="${bs.SHIRT}"]])[1]`;
      await app.click(`${row}//*[contains(@class,"ag-selection-checkbox") or @type="checkbox" or contains(@class,"checkbox")]`, { insideModal: true, note: `Tick ${bs.SHIRT}` });
      await app.sleep(1);
      await bs.pickerOk(app);
    });

    await test.step('6. Read the grid (Product / Packing / Barcode / Print Qty)', async () => {
      const rows = await bs.gridRows(app);
      const r = rows.find((x) => bs.col(x, 'Product') === bs.SHIRT && bs.col(x, 'Barcode').includes(CODE));
      expect(r, `the grid lists QA_Shirt with its barcode ${CODE}`).toBeTruthy();
      expect(bs.printQty(r), `Print Qty = stock ${stock}`).toBe(stock);
    });

    await test.step('7. Click "P Print"', async () => {
      await bs.pressPrint(app);
      await app.waitText('Print Barcode');
    });

    await test.step('8. Look at the "Print Barcode" format window, then press "Esc Close" (do not press Print)', async () => {
      halt(app);
      expect(await bs.formatOpen(app), 'P Print opens the "Print Barcode" window').toBe(true);
      const f = await bs.formats(app);
      expect(f.options.length, 'a Select Format combobox with formats').toBeGreaterThan(0);
      for (const b of ['F Preview', 'Esc Close', 'P Print']) {
        await app.assertVisible(`xpath=(//${MODAL}[contains(.,"Print Barcode")])[last()]//button[normalize-space()="${b}"]`, { note: `button ${b}` });
      }
      await app.click(`xpath=(//${MODAL}[contains(.,"Print Barcode")])[last()]//button[normalize-space()="Esc Close"]`, { insideModal: true, note: 'Esc Close (never Print)' });
      await app.sleep(1.5);
      expect(await bs.formatOpen(app), 'the format window is closed without printing').toBe(false);
    });
  } finally {
    await app.cleanup(async () => {
      await bs.closeWindows(app);
      await bs.home(app);
    });
  }
});
