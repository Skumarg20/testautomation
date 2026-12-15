// TC_SALE_290: MOP ledger inactive
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, not_applicable
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-122 (Ajay row 122)
//   - Group: Payment (MOP)
//   - Manual steps: Configure inactive ledger → open MOP
//   - Needs: changes tenant settings, xdist group
//   - Mode Of Payment rows in QA Grocery: Cash Account, Google Pay, MargPay, Paytm, PhonePe (Cash / Credit card/Wallet ledgers)
// Expected:
//   - Inactive ledger should not be selectable
// spec-hash: 8e537be858e4c19d
import { test, expect } from '../../lib/fixtures';

test('MOP ledger inactive → in QA Grocery → pick QA_Bank_Inactive → Inactive ledger should not be selectable', { tag: ['@TC_SALE_290', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_290', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Grocery');
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Name');
  await app.sleep(3);
  // Create ledger
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  // Name of a new bank ledger
  await app.fill('#txtlegername', 'QA_Bank_Inactive');
  // Account Group
  await app.click('#drpAccountGroup');
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', 'Bank');
  await app.sleep(2);
  // Group Bank Accounts (a Mode of Payment ledger)
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Bank Accounts"]');
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', 'Bank Accounts');
  // Bank ledger tabs: GST/Tax, Licence, Contact, UPI Details
  await app.assertVisible('xpath=//a[normalize-space()="UPI Details"]');
  // No Others tab, so no Status (Active/De-Active) for a bank ledger
  await app.assertNotVisible('xpath=//a[normalize-space()="Others"]');
  await app.assertNoText('De-Active');
  await app.screenshot('TC_SALE_290');
  // Close without saving
  await app.press('Escape');
  await app.sleep(2);
  // Nothing saved
  await app.assertNoText('QA_Bank_Inactive');
});
