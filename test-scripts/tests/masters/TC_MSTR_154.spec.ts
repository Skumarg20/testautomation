// TC_MSTR_154: Open Master > Inventory Master > HSN / SAC
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/unit-uqc-hsn-rate-masters.md HS-01 (KB careportal_enriched_v5.csv#320937c5, #27613ae1)
//   - Group: HSN / SAC master
// Expected:
//   - "HSN/SAC List" with Create, search
// spec-hash: 44c27a74210df1d6
import { test, expect } from '../../lib/fixtures';

test('Open Master > Inventory Master > HSN / SAC → in QA GST Automobile → go to /mstr/hsn → "HSN/SAC List" with Create, search', { tag: ['@TC_MSTR_154', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_154', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Automobile');
  // Master > Inventory Master > HSN / SAC
  await app.goto('/mstr/hsn');
  // 'HSN/SAC List'
  await app.waitText('HSN/SAC List');
  // Create/F2
  await app.assertVisible('xpath=//button[contains(normalize-space(),"Create/F2")]');
  // Search box
  await app.assertVisible('input[placeholder="Search here.."]');
  // Search 3004
  await app.fill('input[placeholder="Search here.."]', '3004');
  await app.sleep(2.5);
  // Search finds QA_HSN_4 (3004)
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")]//div[normalize-space()="3004"]');
  await app.screenshot('TC_MSTR_154');
});
