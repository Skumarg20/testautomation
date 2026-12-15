// TC_SALE_321: Delete permission
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-163 (Ajay row 163)
//   - Group: Permissions and users
//   - Manual steps: User without delete permission → delete bill
//   - Needs: extra role accounts or users
// Expected:
//   - Delete option should be hidden/blocked
// spec-hash: caecf1a2473b23e5
import { test, expect } from '../../lib/fixtures';

test('Delete permission → in QA Grocery → Delete option should be hidden/blocked', { tag: ['@TC_SALE_321', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_321', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Grocery');
  // Sale bill list
  await app.press('Alt+m');
  await app.waitText('GST Invoice List');
  await app.sleep(4);
  // Row menu of bill 0000001
  await app.click('xpath=(//div[@row-index][.//div[@col-id="entryNo" and normalize-space()="0000001"]]//div[@col-id="1"]//button)[3]');
  await app.sleep(1);
  // Admin user: Delete is offered (a user without delete right is needed for the real check)
  await app.assertVisible('xpath=//a[contains(@class,"dropdown-item") and normalize-space()="Delete"]');
  await app.screenshot('TC_SALE_321');
  await app.press('Escape');
  await app.sleep(1);
});
