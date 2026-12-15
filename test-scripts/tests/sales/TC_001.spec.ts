// TC_001: TC_CHEM_195 Chemist sale grid columns: Product, Packing, Batch, Exp. Date, Unit, M.R.P, Amount
// Source YAML: test-cases/saved/TC_001.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: studio, draft-lines
// Preconditions:
//   - Created by overnight-agent | 2026-11-18 03:16
// spec-hash: 8b491bc316daae34
import { test, expect } from '../../lib/fixtures';

test('TC_CHEM_195 Chemist sale grid columns: Product, Packing, Batch, Exp. Date, Unit… → open Sale Bill', { tag: ['@TC_001', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_001', createsData: false });
  // Open Sale Bill
  await app.openScreen('sale_bill');
  // Wait 2 seconds
  await app.sleep(2);
  // Verify "Patient Mob./ID"
  await app.assertText('Patient Mob./ID');
  // Verify "Patient Name"
  await app.assertText('Patient Name');
  // Verify "Address"
  await app.assertText('Address');
  // Verify "Doctor Mob./ID"
  await app.assertText('Doctor Mob./ID');
  // Verify "Doctor Name"
  await app.assertText('Doctor Name');
  // Verify "Product"
  await app.assertText('Product');
  // Verify "Packing"
  await app.assertText('Packing');
  // Verify "Batch"
  await app.assertText('Batch', { note: 'Verify "Batch"' });
  // Verify "Exp. Date"
  await app.assertText('Exp. Date');
  // Verify "M.R.P"
  await app.assertText('M.R.P');
  // Verify "Amount"
  await app.assertText('Amount');
});
