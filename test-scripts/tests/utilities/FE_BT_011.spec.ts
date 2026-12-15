// FE_BT_011: Barcode label preview of a variant shows parameter values and Print Name (MBC-1916, MBC-6722)   (P2, Functional)
// Expected: Label shows Design / Size / Color values and the item's Print Name.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 12; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Garment; Print Name Required? = Yes; QA_Shirt has a Print Name
// Test data (sheet): QA_Shirt
// Sheet notes: Existing TC_GARM_109 (Valid, kept)
// Company QA Garment; data: QA_Shirt; its Print Name is read from the Item List 'Print Name' column (Print Name Required? = Yes)
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: Item List column caption 'Print Name' (itemListValue)
// TODO live: MBC-1916 / MBC-6722
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Barcode label preview of a variant shows parameter values and Print Name → Print Name Required? = Yes → Print Barcode Item Wise QA_Shirt → P Print → Garment_Parameter_38_38 → F Preview → label shows Design / Size / Color and the Print Name',
  { tag: ['@FE_BT_011', '@p2', '@utilities', '@barcode', '@label-content-parameter'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_011', createsData: false });
  await app.useCompany(bc.GARMENT);
  await app.ensureSetting('Print Name Required? = Yes');
  const printName = await bc.itemListValue(app, bc.SHIRT, 'Print Name');
  bc.needData(printName !== '', 'a Print Name on QA_Shirt');
  await bc.openPrintBarcode(app);
  await bc.itemWise(app, [bc.SHIRT]);
  const r = (await bc.gridRows(app))[0];
  await bc.pressPrint(app);
  await bc.chooseFormat(app, bc.GARMENT_TEMPLATE);
  const pdf = await bc.preview(app, 'FE_BT_011');
  expect([bc.col(r, 'Size'), bc.col(r, 'Color')].every((v) => v !== ''), 'the variant has Size and Color').toBe(true);
  for (const h of ['Design', 'Size', 'Color']) {
    const v = bc.col(r, h);
    if (v) expect(pdf.text, `${h} value ${v}`).toContain(v);
  }
  expect(pdf.text, `Print Name ${printName}`).toContain(printName);
  await bc.closeWindows(app, 4);
  await bc.home(app);
});
