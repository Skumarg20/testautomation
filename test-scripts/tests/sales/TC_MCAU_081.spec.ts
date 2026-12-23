// TC_MCAU_081: Barcode Required = Serial wise: scanning an IMEI picks that serial in Sale Bill
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Control Room > Barcode Required = Serial wise
//   - Data: unique-value parameter IMEI linked with barcode; serial in stock
//   - Manual steps: Sale Bill -> scan / type the IMEI in the barcode field
//   - KB: 01-feature-inventory.md K6 (serial scan gated by CR 103 = 5); 14-cross-feature-interactions.md (scan with profile 5 selects the first parameter row whose balanceQty >= DefaultQty)
// Expected:
//   - Item is added with qty 1 and that IMEI selected, without opening the selection grid
// Sources: 01-feature-inventory.md K6 (from the case); TC_CSAL_033 (Ctrl+B fast scan)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Serial wise barcode → Barcode Required = Serial wise → scan an IMEI in the barcode field → item qty 1 with that IMEI, no selection grid', { tag: ['@TC_MCAU_081', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'No QA serial item has its IMEI parameter linked with barcode (case data), and the barcode cell of a parameter-mode bill was never recorded in Mobile Trade');
  app.meta({ id: 'TC_MCAU_081', createsData: false });
  // Open the QA test company QA Mobile Trade (the library puts it back to its baseline first)
  await app.useCompany('QA Mobile Trade');
  // Control Room: Barcode Required = Serial wise for this test (IMEI scan; put back after it)
  await app.ensureSetting('Barcode Required = Serial wise');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Not established (see the fixme reason):
  //   sale bill, type an in-stock IMEI in the barcode cell + Enter
  //   row: QA_Item_IMEI qty 1.00 with that IMEI; no Avl. Serial No window
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
});
