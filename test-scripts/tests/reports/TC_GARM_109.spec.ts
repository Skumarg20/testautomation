// TC_GARM_109: Barcode label preview of a variant shows parameter values and Print Name (MBC-1916, MBC-6722)   (P2)
// Source: test-cases/trades/trade_garment.yaml (draft, no robot steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Test data the script makes itself: a purchase bill of QA_Shirt S/Black x1 (fresh supplier Invoice No. QA-G109_<time>,
// supplier QA_Supplier_Reg created when missing), so the variant whose values the label must show has stock; deleted at
// the end. The Print Name is read from the Item List (precondition: QA_Shirt has one).
// Settings: 'Print Name Required?' = Yes (ensured; the fixture puts it back). Barcode Management settings are never
// touched (QA Garment is set up Parameter wise / Automatic).
// QUESTION: the purchase variant window's Design/Style box is not filled by the script (its selector is not known), so
// the variant has no Design value the script knows: the label's Design is NOT asserted, only Size S and Color Black.
// QUESTION: expected 3 ("if no preview opens within 30 s, record it", live note D6): the preview is waited for up to
// 60 s (lib/barcodeSteps.preview) and a missing preview FAILS the case (expected 1-2 cannot be met without it).
// Destructive: saves one purchase bill in QA Garment (deleted in the clean-up); nothing is printed.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as osr from '../../lib/outstandingReportSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as bc from '../../lib/barcodeSteps';
import { dmy, today } from '../../lib/render';

// ---------------------------------------------------------------- local purchase steps (purchase/TC_GARM_044)
// Purchase > Bill > F2, supplier, Invoice No.: lib/purchaseSteps (live 11-15 Dec-2026). 'Selected Product' variant window:
// TODO live (selectors of purchase/TC_GARM_044 and lib/barcodeSteps.garmentPurchase, never run): Size / Color are the
// row's 1st / 2nd select, the boxes are found by id (qty / urchase / mrp), Enter on the last box adds the next row.
const CO = 'QA Garment';
const SHIRT = 'QA_Shirt';
const SUPPLIER = 'QA_Supplier_Reg';
interface Variant { size: string; color: string; qty: number; rate?: number; mrp?: number }

/** Purchase > Bill > Create (F2) -> 'Select Party' -> the supplier (created when missing) -> Start Manual Entry when asked. */
async function newPurchase(app: App): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, SUPPLIER);
  await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER, { note: `Party ${SUPPLIER}` });
}

/** Product cell of line `row`: Enter -> 'Select Item' -> QA_Shirt -> Enter: the 'Selected Product' variant window opens. */
async function shirtOnLine(app: App, row: number): Promise<void> {
  await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="itemLinkID"])[1]`, { optional: true, note: `Product cell of line ${row + 1}` });
  await app.press('Enter', { target: `#txt-itemLinkID-${row}`, optional: true, unlessText: 'Select Item', note: 'Enter in the Product cell' });
  await app.press('Space', { target: `#txt-itemLinkID-${row}`, optional: true, unlessText: 'Select Item', note: 'Space: item list (when Enter did not open it)' });
  await app.waitText('Select Item');
  await app.sleep(1);
  await app.fill('input#searchItems', SHIRT, { insideModal: true, note: `Search ${SHIRT}` });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems', note: `Take ${SHIRT}` });
  await app.sleep(3);
  await app.waitText('Selected Product', { note: "'Selected Product' variant window" });
  await app.sleep(1.5);
}

/** Rows of the 'Selected Product' window: Size / Color, Qty, Purchase Rate, MRP; then OK. */
async function fillVariants(app: App, rows: Variant[]): Promise<void> {
  for (let i = 0; i < rows.length; i++) {
    const v = rows[i];
    const r = `//ngb-modal-window//div[@row-index="${i}"]`;
    await app.select(`xpath=(${r}//select)[1]`, v.size, { note: `Row ${i + 1}: Size ${v.size}` });
    await app.select(`xpath=(${r}//select)[2]`, v.color, { note: `Row ${i + 1}: Color ${v.color}` });
    await app.fill(`xpath=${r}//input[contains(@id,"qty") or contains(@id,"quantity")]`, v.qty, { insideModal: true, note: `Row ${i + 1}: Qty ${v.qty}` });
    await app.fill(`xpath=${r}//input[contains(@id,"urchase") or contains(@id,"pRate")]`, v.rate ?? 200, { insideModal: true, note: `Row ${i + 1}: Purchase Rate ${v.rate ?? 200}` });
    await app.fill(`xpath=${r}//input[contains(translate(@id,"MRP","mrp"),"mrp")]`, v.mrp ?? 350, { insideModal: true, note: `Row ${i + 1}: MRP ${v.mrp ?? 350}` });
    if (i < rows.length - 1) {
      await app.press('Enter', { note: 'Next variant row' });
      await app.sleep(1);
    }
  }
  await app.click('xpath=(//ngb-modal-window[contains(.,"Selected Product")]//button[normalize-space()="OK" or normalize-space()="Ok" or contains(normalize-space(),"Save")])[last()]', { insideModal: true, note: 'OK on the variant window' });
  await app.sleep(2);
}

/** One saved purchase bill of QA_Shirt `rows`, supplier invoice `inv`; checked in the Purchase Bill List. */
async function buyVariants(app: App, inv: string, rows: Variant[]): Promise<void> {
  await newPurchase(app);
  await pur.billHeader(app, inv);
  await shirtOnLine(app, 0);
  await fillVariants(app, rows);
  await pur.savePurchaseBill(app);
  await os.home(app);
  await pur.findBill(app, inv);
  await os.home(app);
}

// Print Barcode screen: lib/barcodeSteps (route /report/printbarcode with the top-search fallback of reports/TC_GARM_106,
// Print Criteria select#Type, picker window tick + Ok, grid read by header text, 'P Print' -> format window, 'F Preview'
// read as a PDF, Esc Close). The format window's Print is NEVER pressed: no label goes to a printer.

const TEMPLATE = bc.GARMENT_TEMPLATE;   // Garment_Parameter_38_38

test('Barcode label preview of a variant shows parameter values and Print Name (MBC-1916, MBC-6722)',
  { tag: ['@TC_GARM_109', '@p2', '@reports', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_109', createsData: true });
  const inv = os.freshName('QA-G109');
  let bought = false;
  let printName = '';
  let pdf: bc.Pdf = { text: '', pages: 0, images: [], shown: false };

  try {
    await test.step('1. Log in and open company QA Garment', async () => {
      await app.useCompany(CO);
      await app.ensureSetting("Print Name Required? = Yes");
      printName = (await bc.itemListValue(app, SHIRT, 'Print Name')).trim();
      if (!app.failed) expect(printName, 'precondition: QA_Shirt has a Print Name (Master > Item)').toBeTruthy();
      bought = true;
      await buyVariants(app, inv, [{ size: 'S', color: 'Black', qty: 1 }]);
    });

    await test.step("2. In the top search type 'print bar' and open 'Print Barcode' (heading 'Barcode Printing', store Main Store)", async () => {
      await bc.openPrintBarcode(app);
    });

    await test.step('3. Print Criteria: Item Wise, tick QA_Shirt, Ok', async () => {
      await bc.itemWise(app, [SHIRT]);
      const rows = (await bc.gridRows(app)).filter((r) => bc.col(r, 'Product') === SHIRT);
      if (!app.failed) expect(rows.some((r) => bc.col(r, 'Color', 'Colour') === 'Black' && bc.col(r, 'Size') === 'S'), 'the S/Black variant is listed').toBe(true);
    });

    await test.step("4. Press 'P Print', choose Garment_Parameter_38_38", async () => {
      await bc.pressPrint(app);
      await app.waitText('Print Barcode');
      const f = await bc.formats(app);
      if (!app.failed) expect(f.options, `the format list offers ${TEMPLATE}`).toContain(TEMPLATE);
      await bc.chooseFormat(app, TEMPLATE);
    });

    await test.step('5. Press F Preview and wait up to 30 seconds', async () => {
      bc.guard(app);
      pdf = await bc.preview(app, 'TC_GARM_109_preview');
    });

    await test.step('6. Read the label preview; close it and press Esc Close (no printing)', async () => {
      bc.guard(app);
      expect(pdf.shown || pdf.text.trim().length > 0, 'a label preview opened (live note D6: none was seen within 30 s once)').toBe(true);
      const text = pdf.text.replace(/\s+/g, ' ');
      expect.soft(text, "label shows the variant's Color value Black").toMatch(/\bBlack\b/);
      expect.soft(text, "label shows the variant's Size value S").toMatch(/(^|[^A-Za-z])S([^A-Za-z]|$)/);
      expect.soft(text, `label shows the item's Print Name "${printName}"`).toContain(printName);
      await bc.closeWindows(app);
      expect(test.info().errors, 'label shows the Size / Color values and the Print Name').toHaveLength(0);
    });
  } finally {
    await app.cleanup(async () => {
      await bc.closeWindows(app);
      if (bought) await pur.deleteBill(app, inv);   // every step optional
      await os.home(app);
    });
  }
});
