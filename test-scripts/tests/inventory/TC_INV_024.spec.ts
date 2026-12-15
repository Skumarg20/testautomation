// TC_INV_024: Service item: choose Product = Service
// Source YAML: test-cases/library/inventory.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: inventory   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/inventory.md IN-09 (KB onedrive_processed_data.csv#26fecc0a)
//   - Group: J13 Inventory stock movement
// Expected:
//   - Fields enabled: Unit 1st, HSN/SAC, Tax Category, Posting Ledger (default No), M.R.P, P. Rate, Cost, S. Rate. Posting Ledger Yes opens the Ledger Master popup. Service items sit under 4 account groups: Direct Expenses, Indirect Expenses, Direct Incomes, Indirect Incomes
// spec-hash: 434e5010115ff18c
import { test, expect } from '../../lib/fixtures';

test('Service item: choose Product = Service → in QA GST Automobile → Fields enabled: Unit 1st, HSN/SAC, Tax Category, Posting Ledger (defa…', { tag: ['@TC_INV_024', '@p2', '@inventory'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_024', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Automobile');
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Create item
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(4);
  // Product type: Service
  await app.select('#typeofSupply', 'Service');
  await app.sleep(1.5);
  // Unit enabled
  await app.assertEnabled('#unit');
  // HSN/SAC enabled
  await app.assertEnabled('#hsn');
  // Tax Category enabled
  await app.assertEnabled('#taxxCategory');
  // Posting Ledger enabled
  await app.assertEnabled('#PostingLedger');
  // M.R.P enabled
  await app.assertEnabled('#txtmrp');
  // Purchase Rate enabled
  await app.assertEnabled('#txtprate');
  // Cost enabled
  await app.assertEnabled('#txtcost');
  // Sale Rate enabled
  await app.assertEnabled('#txtratea');
  // Posting Ledger defaults to No
  await app.assertValue('#PostingLedger', 'No');
  // Packing disabled for a service
  await app.assertDisabled('#txtPacking');
  // Posting Ledger = Yes
  await app.select('#PostingLedger', 'Yes');
  // Ledger list popup opens
  await app.waitText('Select Ledger');
  await app.screenshot('TC_INV_024');
  await app.press('Escape');
  await app.sleep(1);
  await app.press('Escape');
});
