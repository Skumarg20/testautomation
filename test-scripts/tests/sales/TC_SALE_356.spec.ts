// TC_SALE_356: Operator/admin/accountant can or cannot open Sale > Bill and save
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:garment, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/sales-invoice.md SI-26 (skip with reason)
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - UNVERIFIED, no role accounts (D10)
// spec-hash: f007174d9f8fd18c
import { test, expect } from '../../lib/fixtures';

test('Operator/admin/accountant can or cannot open Sale > Bill and save → in QA Garment → open Sale List → UNVERIFIED, no role accounts (D10)', { tag: ['@TC_SALE_356', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_356', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Sale > Bill list opens for the admin login used here (the only login available)
  await app.openScreen('sale_list');
  // Modify (pencil) is offered to the admin
  await app.assertVisible('xpath=//div[@role="row"][.//button[contains(@class,"edit")]]');
  await app.press('Alt+h');
  await app.sleep(2);
});
