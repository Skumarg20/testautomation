// FE_BT_045: Item with no expiry prints a blank Expiry Date, not 01-01-1900   (P2, Edge)
// Expected: Expiry Date and MFG. Date are blank.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 46; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist; QA_BT_NoExp with empty expiry
// Test data (sheet): -
// Company QA GST Chemist; data: item QA_BT_NoExp with an empty expiry (BLOCKED when missing); template with Expiry Date and MFG. Date made per run
//   and deleted
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: criterion caption 'Manual Item Wise'
// TODO live: blank = no 1900 date on the label
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Item with no expiry prints a blank Expiry Date, not 01-01-1900 → template with Item Name, Expiry Date, MFG. Date → Print Barcode QA_BT_NoExp via Item Wise, Manual Item Wise and the Item List icon → Preview → Expiry Date and MFG. Date blank',
  { tag: ['@FE_BT_045', '@p2', '@utilities', '@barcode', '@label-content-dates'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_045', createsData: true });
  await app.useCompany(bc.CHEMIST);
  const ITEM = 'QA_BT_NoExp';
  const name = bc.freshName('QA_BT_Exp');
  try {
    await bc.ensureTemplate(app, name, ['Item Name', 'Expiry Date', 'MFG. Date']);
    const noOldDate = (t: string) => !/0?1[-/.]0?1[-/.](19)?00\b|1900/.test(t);
    // a) Item Wise
    await bc.openPrintBarcode(app);
    await bc.itemWise(app, [ITEM]);
    await bc.pressPrint(app);
    await bc.chooseFormat(app, name);
    let pdf = await bc.preview(app, 'FE_BT_045_itemwise');
    expect(pdf.text, 'the label is for the item').toContain(ITEM);
    expect(noOldDate(pdf.text), 'Item Wise: no 01-01-1900').toBe(true);
    await bc.closeWindows(app, 4);
    // b) Manual Item Wise
    await bc.openPrintBarcode(app);
    await bc.criteria(app, 'Manual Item Wise');
    await app.waitText('Select Item');
    await bc.tickInPicker(app, ITEM);
    await bc.pickerOk(app);
    await bc.pressPrint(app);
    await bc.chooseFormat(app, name);
    pdf = await bc.preview(app, 'FE_BT_045_manual');
    expect(noOldDate(pdf.text), 'Manual Item Wise: no 01-01-1900').toBe(true);
    await bc.closeWindows(app, 4);
    // c) Item List icon
    await bc.fromItemList(app, ITEM);
    await bc.pressPrint(app);
    await bc.chooseFormat(app, name);
    pdf = await bc.preview(app, 'FE_BT_045_itemlist');
    expect(noOldDate(pdf.text), 'Item List icon: no 01-01-1900').toBe(true);
    await bc.closeWindows(app, 4);
  } finally {
    await app.cleanup(async () => { await bc.deleteTemplatesLike(app, 'QA_BT_Exp_'); });
  }
});
