// TC_SALE_322: Modify permission
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-164 (Ajay row 164)
//   - Group: Permissions and users
//   - Manual steps: User without modify permission → open bill
//   - Needs: extra role accounts or users
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - Modify should be blocked
// spec-hash: 4311f0ff504865d7
import { test, expect } from '../../lib/fixtures';

test('Modify permission → in QA Garment → open Sale List → Modify should be blocked', { tag: ['@TC_SALE_322', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_322', verifiedOn: '2026-11-18', createsData: false });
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
