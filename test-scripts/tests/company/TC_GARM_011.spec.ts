// TC_GARM_011: Parameters wise Inventory = No turns the sale and purchase editors back to the normal grid
// Source YAML: test-cases/trades/trade_garment.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: company   Priority: p1   Category: SUPPORTING
// Tags: trade:garment, settings, sales, purchase, unverified, hand-written, not-run-yet
// Preconditions:
//   - Settings: a test company where 4202 can be switched (MBC-4688 says Garment is locked at Yes - if the dropdown is disabled, record that and stop)
//   - Manual steps: Parameters wise Inventory = No -> refresh -> open Sale > Bill and Purchase > Bill
//   - Open question (re-check 2026-11-17): jira:MBC-4688 (Done) confirms Garment and Mobile default to Yes and are non-editable, so the No-state screen effect is not documented; note the live Control Room id is select#ddl6005 'Parameters wise Inventory' (No in Chemist/Pharma/Billing crawls), not 4202 - which company can switch it?
//   - KB: 09-inventory-barcode-batch-serial.md 2.3 part-2 (4202 turns the whole editor into parameter mode; many grid columns hidden, sale.factory.ts:106, purchase.bill.factory.ts:109); jira:MBC-4688
// Expected:
//   - With No: no variant (parameter) window after item selection and the hidden grid columns come back; with Yes: the garment flow (Barcode cell, Select Item, variant window)
// Sources: jira:MBC-4688; 09-inventory-barcode-batch-serial.md 2.3
// FIXME: MBC-4688 locks the setting at Yes in Garment/Mobile (TC_GARM_128), so no QA company can show the No state; the No-state screen effect is an open question in the case
import { test, expect } from '../../lib/fixtures';

test('Parameters wise Inventory = No in a garment-type editor → set No → refresh → Sale Bill and Purchase Bill show the normal grid, no variant window', { tag: ['@TC_GARM_011', '@p1', '@company'] }, async ({ app }) => {
  test.fixme(true, 'MBC-4688 locks the setting at Yes in Garment/Mobile (TC_GARM_128), so no QA company can show the No state; the No-state screen effect is an open question in the case');
  app.meta({ id: 'TC_GARM_011', createsData: true });
  await app.useCompany('QA GST Garment');
});
