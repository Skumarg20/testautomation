// TC_SALE_020: Database repair completes
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:chemist, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/chemist-sale-bill.md DB-01
//   - Status: Ported, no result assertion in the original
// Expected:
//   - Repair DataBase asks for confirmation
//   - After Yes the app shows Database Updated Successfully
// Destructive: yes
// spec-hash: 13839479d5f12efb
import { test, expect } from '../../lib/fixtures';

test('Database repair completes → in QA Chemist → open Utilities → Repair DataBase asks for confirmation', { tag: ['@TC_SALE_020', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_020', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Chemist');
  // Utilities & Tools
  await app.openScreen('utilities');
  // Click the page so the side menu closes
  await app.clickText('Other Tools');
  // Repair DataBase (Data Management card)
  await app.clickText('Repair DataBase');
  // App asks: Update DataBase?
  await app.waitText('Are you sure want to update DataBase');
  await app.clickText('Yes', { insideModal: true });
  // App confirms the repair
  await app.waitText('Database Updated Successfully');
  await app.screenshot('TC_SALE_020');
});
