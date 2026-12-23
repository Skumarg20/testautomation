// FE_BT_050: Store select drives the rows; scrap store is not offered   (P3, Functional)
// Expected: Print Qty reflects Store B stock (2); the scrap store is not in the list.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 51; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Chemist with 2 stores; QA_BT_Item1 stock 4 in Store A, 2 in Store B
// Test data (sheet): -
// Sheet notes: Print Qty = stock rule from TC_GARM_106 live spec.
// Company QA GST Chemist; data: QA_Item_GST12 with stock 4 in the first store and 2 in the second (sheet Store A / Store B): set up BY HAND; BLOCKED
//   when there is no second store
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: Store select: formControlName 'fromStore' / 'Storelinkid' (backend/knowledge/inventory.yaml)
// TODO live: the 4 / 2 stock split is a manual precondition
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Store select drives the rows; scrap store not offered → Print Barcode → open the Store list (no scrap store) → Store = Store B → Item Wise QA_Item_GST12 → Print Qty = Store B stock 2',
  { tag: ['@FE_BT_050', '@p3', '@utilities', '@barcode', '@print-store'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_050', createsData: false });
  await app.useCompany(bc.CHEMIST);
  await app.ensureSetting('Multi Store = Yes');
  await bc.openPrintBarcode(app);
  const store = app.page.locator('select[formcontrolname="fromStore"], select[formcontrolname="Storelinkid"], select#fromStore, select#Storelinkid').first();
  const opts = (await store.locator('option').allTextContents()).map((s) => s.trim()).filter(Boolean);
  await app.note(`Stores offered: ${opts.join(', ')}`);
  expect(opts.some((o) => /scrap/i.test(o)), 'the scrap store is not offered').toBe(false);
  bc.needData(opts.length >= 2, 'a second store (Store B) in QA GST Chemist');
  await store.selectOption({ label: opts[1] });
  await app.sleep(2);
  await bc.itemWise(app, [bc.ITEM1]);
  const row = bc.rowOf(await bc.gridRows(app), bc.ITEM1);
  await app.screenshot('FE_BT_050');
  expect(bc.printQty(row), `Print Qty = stock of ${bc.ITEM1} in ${opts[1]} (2)`).toBe(2);
  await bc.home(app);
});
