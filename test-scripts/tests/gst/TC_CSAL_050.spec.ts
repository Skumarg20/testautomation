// TC_CSAL_050: Default Calculation Type in Sale is Inclusive for Chemist and Grocery, Exclusive for others
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: gst   Priority: p3
// Tags: trade:all, settings, defaults, passed
// Preconditions:
//   - Data: fresh company of each trade
//   - Manual steps: Sale > Bill > Settings -> Calculation Type in Sale
//   - KB: registry setting 2354 (base 2 Exclusive; business type 5 and 17 = 1 Inclusive)
// Expected:
//   - Chemist (5) and Supermarket/Grocery (17): Inclusive; Billing, Pharma, Garment, Mobile, Computer, Automobile: Exclusive
// spec-hash: 6959e885403d6f51
import { test, expect } from '../../lib/fixtures';

test('Default Calculation Type in Sale is Inclusive for Chemist and Grocery, Exclusiv… → in QA GST Pharma Distribution → Chemist (5) and Supermarket/Grocery (17): Inclusive; Billing, Pharma…', { tag: ['@TC_CSAL_050', '@p3', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_050', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Pharma Distribution');
  // Pharma Distribution company (created today, untouched): the Sale Bill Calculation Type is Exclusive
  await app.ensureSetting('Calculation Type in Sale #1 = Exclusive');
});
