// TC_MCAU_010: Mobile Trade defaults negative stock to Not Allowed; Computer Hardware and Automobile keep Allowed
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: company   Priority: p1   Category: SUPPORTING
// Tags: trade:mobile, trade:computer, trade:automobile, settings, defaults, hand-written, not-run-yet
// Preconditions:
//   - Settings: read the negative stock setting (Control Room id 151 'negativeAllowed', options 1 Yes, 2 No, 3 Item wise) in a type 12, 19 and 2 company
//   - KB: business-type-matrix.md row 151 (base T^^^^^^1; BT 8 and BT 12 = T^^^^^^2; BT 2 and 19 = base); 09-inventory-barcode-batch-serial.md K14
// Expected:
//   - Mobile Trade: negative stock = No (2)
//   - Computer Hardware and Automobile: negative stock = Yes (1)
// Sources: backend/knowledge/control_room.yaml (Stock Negative sub-window, id 151 defaults: Mobile 2, others 1)
// FIXME: Negative stock (setting 151) lives in the Configure sub-window of "Allow Negative Stock Billing" (path unverified); it is not one of the 548 Control Room dropdown labels the library can read, so no assertSetting is possible
import { test, expect } from '../../lib/fixtures';

test('Negative stock default by trade → QA GST Mobile Trade: negative stock = No → QA GST Computer Hardware and QA GST Automobile: Yes', { tag: ['@TC_MCAU_010', '@p1', '@company'] }, async ({ app }) => {
  test.fixme(true, 'Negative stock (setting 151) lives in the Configure sub-window of "Allow Negative Stock Billing" (path unverified); it is not one of the 548 Control Room dropdown labels the library can read, so no assertSetting is possible');
  app.meta({ id: 'TC_MCAU_010', createsData: false });
  await app.useCompany('QA GST Mobile Trade');
});
