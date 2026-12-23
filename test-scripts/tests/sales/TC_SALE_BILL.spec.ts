// TC_SALE_BILL: sale bill
// Source YAML: test-cases/saved/TC_SALE_BILL.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Preconditions:
//   - Created by ajay | 2026-10-16 15:57
// spec-hash: 620b0a19f38bb29b
import { test, expect } from '../../lib/fixtures';

test('sale bill → open Sale Bill', { tag: ['@TC_SALE_BILL', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_BILL', createsData: false });
  await app.openScreen('sale_bill');
  await app.setParty('cash account');
  await app.addBarcode('11110001');
});
