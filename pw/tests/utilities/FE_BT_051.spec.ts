// FE_BT_051: A printed label's barcode, scanned in a Sale Bill, loads the same item and batch   (P1, Integration)
// Expected: The line loads QA_BT_Batch with batch B2; no "Not Available" alert.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 52; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist (Batch wise); QA_BT_Batch batch B2 printed with QA_BT_Label1
// Test data (sheet): barcode of B2
// Sheet notes: Do not save the sale.
// Company QA Pharma Distribution; data: QA_BATCH_ITEM second batch (sheet QA_BT_Batch B2 in QA Chemist); party QA_Party_Debtor (sheet QA_Customer);
//   the sale bill is NOT saved
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: template: the company default (must print Barcode Number)
// TODO live: barcode cell #txt-tmp_barcode-0 / col-id tmp_barcode (sale grid); batch cell col-id batchLinkID assumed
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('A printed label\'s barcode scanned in a Sale Bill loads the same item and batch → Print Barcode QA_BATCH_ITEM batch 2 → Preview: read the Barcode Number → Sale Bill (Alt+N), party QA_Party_Debtor → type the number in the barcode cell + Enter → the line is QA_BATCH_ITEM, batch 2, no \'Not Available\' → Esc, discard',
  { tag: ['@FE_BT_051', '@p1', '@utilities', '@barcode', '@cross-module-sale-scan'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_051', createsData: false });
  await app.useCompany(bc.PHARMA);
  await app.ensureSetting('Barcode Management = Yes');
  await bc.openPrintBarcode(app);
  await bc.itemWise(app, [bc.BATCH_ITEM]);
  const rows = (await bc.gridRows(app)).filter((r) => bc.col(r, 'Product') === bc.BATCH_ITEM);
  bc.needData(rows.length >= 2, `${bc.BATCH_ITEM} with two batches`);
  const b2 = rows[1];
  for (const r of rows) await bc.setPrintQty(app, r._row, r === b2 ? 1 : 0);
  const code = bc.col(b2, 'Barcode');
  const batch = bc.col(b2, 'Batch');
  await bc.pressPrint(app);
  const pdf = await bc.preview(app, 'FE_BT_051_label');
  expect(pdf.text, `the label shows barcode ${code}`).toContain(code);
  await bc.closeWindows(app, 4);
  // 2-3. Sale bill: scan it
  await bc.home(app);
  await app.press('Alt+n', { note: 'New Sale Bill' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', bc.PARTY, { insideModal: true });
  await app.sleep(2.5);
  await app.press('Enter', { target: 'input#SearchBox', note: `Party ${bc.PARTY}` });
  await app.sleep(3);
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Item"]]//*[normalize-space()="×"]', { optional: true, insideModal: true });
  const t0 = await bc.mark(app);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]', { note: 'Barcode cell of line 1' });
  await app.page.keyboard.type(code, { delay: 40 });
  await app.page.keyboard.press('Enter');
  await app.sleep(3);
  const said = await bc.said(app, t0);
  await app.screenshot('FE_BT_051_scan');
  expect(said, "no 'Not Available' alert").not.toMatch(/Not Available/i);
  await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${bc.BATCH_ITEM}")]`, { note: `line 1 is ${bc.BATCH_ITEM}` });
  await app.assertVisible(`xpath=//div[@row-index="0"]//div[contains(@col-id,"batch") or contains(@col-id,"Batch")][contains(.,"${batch}")]`, { note: `batch ${batch}` });
  // 4. Esc and discard
  await bc.home(app);
});
