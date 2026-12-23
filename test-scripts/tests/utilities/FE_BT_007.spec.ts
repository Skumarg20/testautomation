// FE_BT_007: Print from a Barcode Generation order opens Print Barcode with that order's variants   (P2, Integration)
// Expected: Print Barcode grid lists S/Black 5 and M/Red 5 with parameter values.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 8; Verified in App: Not run). Module: utilities (Barcode Template)
// Preconditions (sheet): QA Garment; CR 4381 BarCode Generate = Yes; an order with S/Black 5, M/Red 5
// Test data (sheet): order QA
// Sheet notes: Existing TC_GARM_104 (Valid, kept)
// Company QA Garment; data: an existing Barcode Generation order with S/Black 5 and M/Red 5 (BLOCKED when the list is empty)
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: the order is NOT created by the test: make one by hand (QA_Shirt S/Black 5, M/Red 5) and keep it first in the list
// TODO live: Print button of the Barcode Generation list (text / title "Print" assumed)
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Print from a Barcode Generation order lists that order\'s variants → BarCode Generate = Yes → Purchase > BarCode Generation list → select the order → Print → Print Barcode grid S/Black 5 and M/Red 5 with parameter values → Esc Close',
  { tag: ['@FE_BT_007', '@p2', '@utilities', '@barcode', '@barcode-generation-print'] }, async ({ app }) => {
  app.meta({ id: 'FE_BT_007', createsData: false });
  await app.useCompany(bc.GARMENT);
  await app.ensureSetting('BarCode Generate = Yes');
  await bc.home(app);
  await app.goto('/mstr/barcodegeneratelist');
  await app.waitText('Barcode Generat', { note: 'Barcode Generation list' });
  await app.sleep(3);
  const first = 'xpath=(//div[@role="row"][@row-index="0"])[1]';
  bc.needData((await app.page.locator(first).count()) > 0, 'a Barcode Generation order (QA_Shirt S/Black 5, M/Red 5)');
  await app.click(`${first}//div[@col-id][1]`, { note: 'Select the order' });
  await app.click('xpath=(//button[normalize-space()="Print" or @title="Print" or contains(@class,"print")])[1]', { note: 'Print' });
  await app.waitText('Barcode Printing');
  const rows = await bc.gridRows(app);
  await app.screenshot('FE_BT_007');
  const has = (size: string, color: string) => rows.find((r) => Object.values(r).includes(size) && Object.values(r).includes(color));
  expect(has('S', 'Black'), 'S/Black listed with its parameter values').toBeTruthy();
  expect(bc.printQty(has('S', 'Black')), 'S/Black 5').toBe(5);
  expect(has('M', 'Red'), 'M/Red listed with its parameter values').toBeTruthy();
  expect(bc.printQty(has('M', 'Red')), 'M/Red 5').toBe(5);
  await bc.closeWindows(app);
  await bc.home(app);
});
