// TC_ACC_127: Advance Receipt Creation
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/outstanding-advance.md OA-061
//   - Scenario: Advance Receipt = ₹1,000
//   - Manual steps: Create receipt of ₹1,000 / Do not select any bill
// Expected:
//   - Outstanding: 0
//   - Advance: 1000
// Destructive: yes
// spec-hash: 5052541dfb33e123
import { test, expect } from '../../lib/fixtures';

test('Advance Receipt Creation → in QA Garment → pick QA_Party_Debtor_127 → save → Outstanding: 0', { tag: ['@TC_ACC_127', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_127', createsData: true });
  await app.useCompany('QA Garment');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Create ledger
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(3);
  // Case-only customer (Sundry Debtors, Bill By Bill default)
  await app.fill('#txtlegername', 'QA_Party_Debtor_127');
  // Station
  await app.fill('#ddlstation', 'Others');
  await app.sleep(2);
  // Pick Others
  await app.click('xpath=//*[@role="listbox"]//*[@role="option" and normalize-space()="Others"]', { note: 'Pick Others' });
  // Mobile (required)
  await app.fill('#txtMobile', '{{mobile}}');
  // Save the ledger (if it exists from an earlier run the form stays open and is closed below)
  await app.press('F10');
  await app.sleep(3);
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New receipt
  await app.press('Alt+r');
  await app.waitText('Receipt Voucher');
  await app.sleep(4);
  // Receipt Mode Cash Account
  await app.press('Enter');
  await app.sleep(1.5);
  // Open the ledger list
  await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open the ledger list' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Debtor_127', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Party_Debtor_127"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('1', { target: '#txt-drAmount-0' });
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.press('0', { target: '#txt-drAmount-0' });
  // Amount 1000
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // Short amount 0
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(4);
  // Save the adjustment without picking a bill
  await app.press('F10');
  await app.waitText('Amount will be transfered into Advance');
  // Proceed (advance)
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  // Advance row
  await app.assertVisible('#txt-adjustmentAmount-0');
  await app.press('1');
  await app.press('0');
  await app.press('0');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Close Bill Adjustment
  await app.press('F10');
  await app.sleep(3);
  // Save the receipt
  await app.press('F10', { optional: true });
  await app.waitText('Receipt Voucher Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('placeholder=Search here..', 'QA_Party_Debtor_127');
  await app.sleep(2);
  // Highlight the customer
  await app.click('xpath=//div[@row-index][.//div[normalize-space()="QA_Party_Debtor_127"]]//div[normalize-space()="QA_Party_Debtor_127"]');
  // Bill-wise outstanding
  await app.press('F8');
  await app.sleep(4);
  await app.waitText('Outstanding');
  // One negative (advance) row of 1,000; shown as -1,000.00 or 1,000.00 Cr
  await app.assertText('1,000.00');
  // No bill row
  await app.assertNoText('Sale Bill');
  await app.screenshot('TC_ACC_127_outstanding');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
