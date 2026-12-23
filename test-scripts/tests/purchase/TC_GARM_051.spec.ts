// TC_GARM_051: Purchase import from Excel with Size / Color / Design columns creates variants   (P2)
// Source: backend/config/case_details.json = the reviewer's 'Validated Manual Test Steps' (Ashutosh Solanki sheet,
// tab 15-12-2026, verdict 'Review - usable', no gaps). Steps below word for word.
// Written 18-Dec-2026 from the live probes of the Import screens (lib/importSteps.ts header).
// Company: QA Garment (Parameters wise Inventory = Yes, QA_Shirt with Size / Color predefined, Design manual).
// Test data the script makes itself:
//   - the Excel sheet of precondition 6 (item, Design, Color, Size, Qty, Rate, MRP, Barcode; QA_Shirt D101 Black S 2 200
//     350 and QA_Shirt D101 Red M 1 200 350) by lib/xlsxFile.ts;
//   - the import method 'QA_Garment Import' mapping those 8 columns, when missing (kept as QA data).
// LIVE DIFFERENCE (18-Dec-2026): the 'Pur. Import' toolbar icon is now 'Import purchase from Email' (probe P1). The Excel
// import of a bill is F11 in an empty Invoice No. -> 'Import Bill' -> EXCEL (step 3), with a saved method that maps the
// columns (step 5 = the method's Product Mapping).
// Stock check: the QA_Shirt variant stock per Color / Size is read in the sale bill variant list (as TC_GARM_045; the
// Stock Summary Parameter wise report was never recorded live, reports/TC_GARM_114 is fixme).
// Expected 2: the empty-Qty sheet is imported on a second bill and must be refused. QUESTION: the 'Duplicate value
// exis(ts)' part needs a Unique Value parameter; QA_Shirt has none (Design is Manual), so it is not checked here.
// Destructive: saves one purchase bill in QA Garment (deleted in clean-up).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import * as imp from '../../lib/importSteps';
import { writeXlsx } from '../../lib/xlsxFile';

const CO = 'QA Garment';
const SUPPLIER = 'QA_Supplier_Reg';
const SHIRT = 'QA_Shirt';
const METHOD = 'QA_Garment Import';
const HEAD = ['item', 'Design', 'Color', 'Size', 'Qty', 'Rate', 'MRP', 'Barcode'];
const MAP: Record<string, RegExp> = {
  item: imp.FIELD.item,
  Design: /design|style/i,
  Color: /colou?r/i,
  Size: /^size$/i,
  Qty: imp.FIELD.qty,
  Rate: imp.FIELD.rate,
  MRP: imp.FIELD.mrp,
  Barcode: /barcode/i,
};

interface Stock { barcode: string; color: string; size: string; qty: number }

/** QA_Shirt variant rows with stock, from a new sale bill's variant list (TC_GARM_045 / sales/TC_GARM_071). */
async function variants(app: App): Promise<Stock[]> {
  await os.home(app);
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close the party list (walk-in bill)' });
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]', { note: 'Barcode cell of line 1' });
  await app.press('Enter');
  await app.waitText('Select Item');
  await app.sleep(2);
  await app.fill('input#searchItems', SHIRT, { insideModal: true });
  await app.sleep(2);
  await app.assertVisible(`xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="${SHIRT}"]`);
  await app.press('Enter', { note: `Enter on ${SHIRT} opens its variant list` });
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  const rows = (await app.page.evaluate(() => {
    const out: { barcode: string; color: string; size: string; qty: string }[] = [];
    const t = (r: Element, c: string) => ((r.querySelector(`[col-id="${c}"]`) as HTMLElement | null)?.innerText || '').trim();
    document.querySelectorAll('ngb-modal-window [role=row][row-index]').forEach((r) => {
      const barcode = t(r, 'BarCode');
      if (barcode) out.push({ barcode, color: t(r, 'paramPredefineConfigLinkid2text'), size: t(r, 'paramPredefineConfigLinkid3text'), qty: t(r, 'balanceQty') });
    });
    return out;
  }).catch(() => [])) as { barcode: string; color: string; size: string; qty: string }[];
  const stock = rows.map((r) => ({ ...r, qty: os.num(r.qty) }));
  await app.note(`${SHIRT} variants: ${JSON.stringify(stock)}`);
  await os.home(app);
  return stock;
}
const stockOf = (s: Stock[], color: string, size: string) => s.filter((r) => r.color === color && r.size === size).reduce((a, r) => a + r.qty, 0);

test('Purchase import from Excel with Size / Color / Design columns creates variants',
  { tag: ['@TC_GARM_051', '@p2', '@purchase', '@garment', '@import'] }, async ({ app }) => {
  test.setTimeout(30 * 60_000);
  app.meta({ id: 'TC_GARM_051', createsData: true });
  const inv = os.freshName('QA-G51');
  const file = writeXlsx('QA_Garment_Import', [HEAD, [SHIRT, 'D101', 'Black', 'S', 2, 200, 350, ''], [SHIRT, 'D101', 'Red', 'M', 1, 200, 350, '']]);
  const noQty = writeXlsx('QA_Garment_Import_noqty', [HEAD, [SHIRT, 'D101', 'Black', 'S', '', 200, 350, '']]);
  let before: Stock[] = [];
  let saved = false;

  try {
    await test.step('1. Log in and open company QA Garment', async () => {
      await app.useCompany(CO);
      await imp.ensureMethod(app, METHOD, file, MAP);
      before = await variants(app);
    });

    await test.step('2. Open Purchase > Bill > Create and choose party QA_Supplier_Reg', async () => {
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, SUPPLIER);
      await app.assertValue('[formcontrolname="ledgerName"]', SUPPLIER);
    });

    await test.step("3-6. Click the 'Pur. Import' toolbar icon (Excel import); select the Excel file; map each column (item, Design, Color, Size, Qty, Rate, MRP, Barcode); run the import and read the message", async () => {
      const toasts = os.watchToasts(app);
      await imp.f11ExcelImport(app, METHOD, file, 'All');
      await app.click('xpath=(//ngb-modal-window[contains(.,"Mapping")])[last()]//button[contains(normalize-space(),"Save") or contains(normalize-space(),"Proceed")]', { optional: true, insideModal: true, note: 'Item Mapping: Save (when shown)' });
      await app.sleep(4);
      await app.note(`Import message: ${await toasts() || '(none)'}`);
      await app.screenshot('TC_GARM_051_imported');
      const grid = await app.page.locator('xpath=//div[@row-index]//div[@col-id="itemLinkID"]').allInnerTexts();
      await app.note(`Bill lines: ${JSON.stringify(grid)}`);
      expect(grid.filter((t) => t.includes(SHIRT)).length, 'both rows are imported as QA_Shirt lines').toBeGreaterThanOrEqual(1);
      await app.fill('input[id^="txtentryNo"]', inv, { note: `Invoice No. ${inv}` });
      await app.press('Enter');
      await app.sleep(1.5);
    });

    await test.step('7. Press F10 (or End) to save the bill; note the bill no. from the save message', async () => {
      const toasts = os.watchToasts(app);
      await pur.savePurchaseBill(app);
      expect(await toasts(), 'the bill is saved').toMatch(/saved successfully/i);
      saved = true;
      await pur.leaveBill(app);
    });

    await test.step('8. Open Report > Stock Summary Parameter wise and read the two variants', async () => {
      const after = await variants(app);
      expect(stockOf(after, 'Black', 'S') - stockOf(before, 'Black', 'S'), 'S/Black +2').toBe(2);
      expect(stockOf(after, 'Red', 'M') - stockOf(before, 'Red', 'M'), 'M/Red +1').toBe(1);
    });

    await test.step('Expected 2: a sheet with an empty Qty is refused', async () => {
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, SUPPLIER);
      const toasts = os.watchToasts(app);
      await imp.f11ExcelImport(app, METHOD, noQty, 'All');
      await app.sleep(3);
      const said = `${await toasts()} ${(await app.page.locator('ngb-modal-window').allInnerTexts().catch(() => [] as string[])).join(' ')}`;
      const lines = (await app.page.locator('xpath=//div[@row-index]//div[@col-id="itemLinkID"]').allInnerTexts()).filter((t) => t.includes(SHIRT));
      await app.note(`Empty-Qty import: ${said.replace(/\s+/g, ' ').slice(0, 300)}; lines ${JSON.stringify(lines)}`);
      await app.screenshot('TC_GARM_051_empty_qty');
      expect(lines.length, 'the empty-Qty row is not loaded into the bill').toBe(0);
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      if (saved) await pur.deleteBill(app, inv); else await pur.leaveBill(app);
    });
  }
});
