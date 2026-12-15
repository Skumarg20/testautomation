// FE_BT_005: Opening stock of different sizes stays per size in barcode print (MBC-18320)   (P1, Integration)
// Expected: Barcode print lists S (3) and M (2) separately.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 6; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Garment; new item QA_Kurta; opening S x3, M x2
// Test data (sheet): QA_Kurta S 3, M 2
// Sheet notes: Existing TC_GARM_033 (Valid, kept); Open bug MBC-18320 (To Do): may fail.
// Company QA Garment; data: a NEW item QA_Kurta_<ddHHmmss> per run in the parameter group of QA_Shirt; opening S x3, M x2
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: item create: Group lookup (#Groupname, Space opens 'Groups') and the parameter group name of QA_Shirt (GROUP in the spec) are
//   assumptions
// TODO live: the opening window for a parameter item (Size select + Qty per row) is not recorded: row selects/inputs are guessed
// TODO live: open bug MBC-18320 (To Do): may fail
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Opening stock of different sizes stays per size in barcode print → create QA_Kurta (parameter group) → Yes to opening → S x3, M x2 → Save → Item List barcode icon → rows S (3) and M (2) separately',
  { tag: ['@FE_BT_005', '@p1', '@utilities', '@barcode', '@print-barcode-opening-stock'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_005', createsData: true });
  await app.useCompany(bc.GARMENT);
  const item = bc.freshName('QA_Kurta');
  const GROUP = 'QA-SH';   // TODO live: the parameter group QA_Shirt uses (Size / Color)
  // 1. Create the item; Yes to add opening
  await bc.home(app);
  await app.openScreen('item_create');
  await app.sleep(4);
  await app.fill('#txtProduct', item, { note: `Product ${item}` });
  await app.press('Space', { target: '#Groupname', note: "Group: 'Groups' window" });
  await app.sleep(2);
  await app.clickText(GROUP, { insideModal: true, exact: false });
  await app.press('Enter', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnSave', { note: 'F10 Save item' });
  await app.sleep(3);
  await app.waitText('pening', { note: 'Add opening stock?' });
  await app.click('#btnYes', { insideModal: true, note: 'Yes: add opening' });
  await app.sleep(3);
  // 2. Opening S x3, M x2 (one row per size), Save
  const lines: [string, number][] = [['S', 3], ['M', 2]];
  for (let i = 0; i < lines.length; i++) {
    const r = `//ngb-modal-window//div[@row-index="${i}"]`;
    await app.select(`xpath=(${r}//select)[1]`, lines[i][0], { note: `Row ${i + 1}: Size ${lines[i][0]}` });
    await app.fill(`xpath=${r}//input[contains(@id,"qty") or contains(@id,"Qty") or contains(@id,"quantity")]`, lines[i][1], { insideModal: true, note: `Opening ${lines[i][1]}` });
    if (i < lines.length - 1) await app.press('Enter');
  }
  await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save") or normalize-space()="OK" or normalize-space()="Ok"])[last()]', { insideModal: true, note: 'Save opening' });
  await app.sleep(3);
  // 3. Item List barcode icon
  await bc.fromItemList(app, item);
  const got = await bc.gridRows(app);
  await app.screenshot('FE_BT_005');
  const size = (r: bc.GridRow) => bc.col(r, 'Size');
  expect(got.length, 'one row per size').toBe(2);
  expect(bc.printQty(got.find((r) => size(r) === 'S')), 'S: 3').toBe(3);
  expect(bc.printQty(got.find((r) => size(r) === 'M')), 'M: 2').toBe(2);
  await bc.closeWindows(app);
  await bc.home(app);
});
