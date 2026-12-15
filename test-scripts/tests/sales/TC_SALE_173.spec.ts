// TC_SALE_173: Customer credit limit
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-072 (Ajay row 72)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: Create bill exceeding party credit limit
//   - Needs: changes tenant settings, xdist group
//   - Data: QA_Party_CreditLimit (credit limit 100, Only Indicate, balance 200.00 from sale bill 0000002)
// Expected:
//   - With a credit limit and action Only Indicate, a Credit Limit Alert (limit, balance, difference) appears when the party is picked and its balance exceeds the limit; billing can continue
// spec-hash: daf032c35eaafbd8
import { test, expect } from '../../lib/fixtures';

test('Customer credit limit → in QA Billing General → open Sale Bill → pick QA_Party_Cr → pick QA_Party_CreditLimit → With a credit limit and action Only Indicate, a Credit Limit Alert (l…', { tag: ['@TC_SALE_173', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_173', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General');
  // New sale bill
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Party name opens Select Party
  await app.fill('[formcontrolname="ledgerName"]', 'QA_Party_Cr', { note: 'Party name opens Select Party' });
  await app.waitText('Select Party');
  await app.clickText('QA_Party_CreditLimit', { insideModal: true });
  // Party QA_Party_CreditLimit (credit limit 100, Only Indicate)
  await app.press('Enter');
  // Alert on picking the party (balance 200.00 > limit 100.00)
  await app.waitText('Credit Limit Alert', { note: 'Alert on picking the party (balance 200.00 > limit 100.00)' });
  await app.assertText('CREDIT LIMIT EXCEED');
  // Party Limit 100.00
  await app.assertVisible('xpath=//ngb-modal-window//div[p[contains(.,"Party Limit")]]/following-sibling::div[contains(.,"100.00")]');
  // Party Balance 200.00
  await app.assertVisible('xpath=//ngb-modal-window//div[p[contains(.,"Party Balance")]]/following-sibling::div[contains(.,"200.00")]', { note: 'Party Balance 200.00' });
  await app.screenshot('TC_SALE_173');
  // Esc closes the Select Item window and the alert (Only Indicate does not block)
  await app.press('Escape', { note: 'Esc closes the Select Item window and the alert (Only Indicate does not block)' });
  await app.sleep(1);
  // Party stays on the bill; billing can go on
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_CreditLimit');
});
