// TC_SALE_349: Sale to a party whose GSTIN is invalid (existing data)
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, negative, trade:garment, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/sales-invoice.md SI-19 (question)
// Expected:
//   - Bill creation/GST classification behaviour UNVERIFIED (B2B vs B2C)
// spec-hash: c25241ea9870fab1
import { test, expect } from '../../lib/fixtures';

test('Sale to a party whose GSTIN is invalid (existing data) → in QA GST Garment → Bill creation/GST classification behaviour UNVERIFIED (B2B vs B2C)', { tag: ['@TC_SALE_349', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_349', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Garment');
  await app.press('Alt+h');
  await app.sleep(2);
});
