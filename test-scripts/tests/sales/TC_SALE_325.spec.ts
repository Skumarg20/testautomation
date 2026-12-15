// TC_SALE_325: Concurrent billing
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-167 (Ajay row 167)
//   - Group: Permissions and users
//   - Manual steps: Create bills from two users simultaneously
//   - Needs: extra role accounts or users
// Expected:
//   - Bill numbers, stock and data should remain consistent
// spec-hash: af48c2d01c39f5e7
import { test, expect } from '../../lib/fixtures';

test('Concurrent billing → in QA Automobile → open Sale Bill → Bill numbers, stock and data should remain consistent', { tag: ['@TC_SALE_325', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_325', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Automobile');
  // Dashboard (Alt+H)
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  // Party window opens on a new bill
  await app.waitText('Select Party');
  await app.sleep(2);
  // Take the first party (Cash Account)
  await app.press('Enter');
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Bill No. is generated for this user; a second user/session at the same time cannot be driven here
  await app.assertVisible('[formcontrolname="entryNo"]');
  await app.screenshot('TC_SALE_325_8808');
  // Close the empty bill
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('Net Sale');
});
