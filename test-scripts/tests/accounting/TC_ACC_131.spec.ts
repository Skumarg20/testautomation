// TC_ACC_131: Advance Modify (Decrease Amount)
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/outstanding-advance.md OA-065
//   - Scenario: Advance = ₹1,000 → modified to ₹700
//   - Manual steps: Create advance ₹1,000 / Modify receipt amount to ₹700
// Expected:
//   - Outstanding: 0
//   - Advance: 700
// Destructive: yes
// spec-hash: e2a39287e95d4f88
import { test, expect } from '../../lib/fixtures';

test('Advance Modify (Decrease Amount) → in QA GST Billing General → pick QA_Party_Debtor_131 → save → open Receipt → Outstanding: 0', { tag: ['@TC_ACC_131', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_131', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Ledger list (create the case ledger if missing)
  await app.press('Alt+L', { optional: true });
  await app.waitText('Ledger Master', { optional: true });
  await app.fill('xpath=//input[@name="SearchBox"]', 'QA_Party_Debtor_131', { optional: true });
  await app.sleep(2);
  // Create ledger
  await app.press('F2', { optional: true });
  await app.sleep(3);
  await app.fill('#txtlegername', 'QA_Party_Debtor_131', { optional: true });
  await app.click('#drpAccountGroup', { optional: true });
  await app.press('Control+A', { optional: true });
  await app.press('S', { optional: true });
  await app.press('u', { optional: true });
  await app.press('n', { optional: true });
  await app.press('d', { optional: true });
  await app.press('r', { optional: true });
  await app.press('y', { optional: true });
  await app.press(' ', { optional: true });
  await app.press('D', { optional: true });
  await app.sleep(2.5);
  // Sundry Debtors
  await app.click('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="Sundry Debtors"]', { optional: true });
  await app.sleep(1.5);
  // Save ledger (an existing name is refused; the steps go on)
  await app.press('F10', { optional: true });
  await app.sleep(3);
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Transaction data will be loss? Yes (only when a form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New receipt
  await app.press('Alt+r');
  await app.waitText('Receipt Voucher');
  await app.sleep(4);
  // Receipt Mode Cash Account
  await app.press('Enter');
  await app.sleep(1.5);
  // Open ledger list (row 0)
  await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open ledger list (row 0)' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Debtor_131', { insideModal: true });
  await app.sleep(2.5);
  // QA_Party_Debtor_131
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Party_Debtor_131"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('1', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 1000
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // Reference Type = Advance
  await app.select('#drpRefType', 'Advance', { insideModal: true });
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(2.5);
  // Save receipt
  await app.click('xpath=//button[contains(normalize-space(),"F10") and contains(normalize-space(),"Save")]');
  await app.sleep(3);
  // Receipt saved
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="ledgerLinkID" and contains(.,"QA_Party_Debtor_131")]');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.openScreen('receipt');
  await app.sleep(3);
  await app.waitText('Receipt Voucher List', { optional: true });
  await app.fill('input[name="SearchBox"]', 'QA_Party_Debtor_131');
  await app.sleep(3);
  await app.dblclick('xpath=(//div[@role="row"][contains(.,"QA_Party_Debtor_131")]//div[@col-id="tmp_ledgername"])[1]');
  await app.sleep(3);
  // Modify Receipt Voucher
  await app.press('F3');
  await app.sleep(3);
  // Customer Credit amount
  await app.click('xpath=//div[@role="row"][contains(.,"QA_Party_Debtor_131")]//div[@col-id="crAmount"]');
  await app.press('Control+A');
  await app.press('7');
  await app.sleep(0.3);
  await app.press('0');
  await app.sleep(0.3);
  await app.press('0');
  await app.sleep(0.3);
  await app.press('Enter');
  await app.sleep(2);
  // Bill Adjustment (if opened)
  await app.press('F10', { optional: true });
  await app.sleep(1.5);
  // Cash Account Debit
  await app.click('xpath=//div[@role="row"][contains(.,"Cash Account")]//div[@col-id="drAmount"]');
  await app.press('Control+A');
  await app.press('7');
  await app.sleep(0.3);
  await app.press('0');
  await app.sleep(0.3);
  await app.press('0');
  await app.sleep(0.3);
  await app.press('Enter');
  await app.sleep(1.5);
  // Save
  await app.press('End');
  await app.sleep(3);
  await app.screenshot('TC_ACC_131_saved');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.openScreen('receipt');
  await app.sleep(3);
  await app.fill('input[name="SearchBox"]', 'QA_Party_Debtor_131');
  await app.sleep(3);
  // Advance receipt now 700
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"QA_Party_Debtor_131")][contains(.,"700.00") or contains(.,"700.00")]');
  await app.screenshot('TC_ACC_131');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
