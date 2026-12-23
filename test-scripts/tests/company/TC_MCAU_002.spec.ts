// TC_MCAU_002: Parameters wise Inventory defaults to Yes in Mobile, Computer Hardware and Automobile companies
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: company   Priority: p1   Category: SUPPORTING
// Tags: trade:mobile, trade:computer, trade:automobile, trade:garment, settings, defaults, hand-written, not-run-yet
// Preconditions:
//   - Settings: read only. Control Room > Inventory Features > search 'Parameter' in a company of business type 12, 19 and 2
//   - KB: registry:setting:4202 (base none; byBusinessType 2, 8, 12, 19 = ^^^^^^T; migration v17.4); 09-inventory-barcode-batch-serial.md 2.3; careportal:307993
//   - Read only, on the QA companies of the trades; "with a Configure button" is not asserted (no recorded selector)
// Expected:
//   - 'Parameters wise Inventory' shows Yes with a Configure button in all three companies
//   - In a Billing [General] company the same setting defaults to No
// Sources: backend/knowledge/control_room.yaml settings_catalogue Parameters wise Inventory (select#ddl6005; qa mobile/computer/automobile Yes, billing No); registry:setting:4202
import { test, expect } from '../../lib/fixtures';

test('Parameters wise Inventory by trade → QA GST Mobile Trade, QA GST Computer Hardware, QA GST Automobile: Parameters wise Inventory = Yes → QA GST Billing General: No', { tag: ['@TC_MCAU_002', '@p1', '@company'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_002', createsData: false });
  await app.useCompany('QA GST Mobile Trade');
  await app.assertSetting('Parameters wise Inventory = Yes');
  await app.useCompany('QA GST Computer Hardware', { noBaseline: true });
  await app.assertSetting('Parameters wise Inventory = Yes');
  await app.useCompany('QA GST Automobile', { noBaseline: true });
  await app.assertSetting('Parameters wise Inventory = Yes');
  await app.useCompany('QA GST Billing General', { noBaseline: true });
  await app.assertSetting('Parameters wise Inventory = No');
});
