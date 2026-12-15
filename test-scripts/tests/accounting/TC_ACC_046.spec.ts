// TC_ACC_046: Create payment with valid account and amount - delete after
// Source YAML: test-cases/library/accounting.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: imported, positive, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/document-catalogue.md PM-001
//   - Group: accounting / payment (5)
//   - Active: yes
// Destructive: yes
// spec-hash: 87812bb1d5fd5306
import { test, expect } from '../../lib/fixtures';

test('Create payment with valid account and amount - delete after → in QA Billing General → save → open Payment', { tag: ['@TC_ACC_046', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_046', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.fill('input[placeholder="Search here.."]', 'Additional Charges On Free Items');
  await app.sleep(3);
  // Additional Charges On Free Items balance
  await app.readValue('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="Additional Charges On Free Items"]]//div[@col-id="0"]', 'lb0', { note: 'Additional Charges On Free Items balance' });
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Payment single entry (Ctrl+F2, knowledge)
  await app.press('Control+F2');
  await app.waitText('Payment Voucher');
  await app.sleep(4);
  // Payment Mode Cash Account
  await app.press('Enter');
  await app.sleep(1.5);
  // Open the ledger list
  await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open the ledger list' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'Additional Charges On Free Items', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Additional Charges On Free Items"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('5', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 5000
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // Short amount 0
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.sleep(1.5);
  // Close the ledger window if it opened
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Narration (target from knowledge)
  await app.fill('[formcontrolname="narration"]', 'Test payment narration', { optional: true });
  // Save the payment
  await app.press('F10');
  // Payment Voucher Saved Successfully
  await app.waitText('Saved Successfully');
  // Close the print window if it opens
  await app.press('Escape', { optional: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.fill('input[placeholder="Search here.."]', 'Additional Charges On Free Items');
  await app.sleep(3);
  // Balance changed by the voucher
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="Additional Charges On Free Items"]]//div[@col-id="0"][normalize-space(.)="{ctx.lb0}"]', { note: 'Balance changed by the voucher' });
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Payment Voucher List
  await app.openScreen('payment');
  await app.waitText('Payment Voucher List');
  await app.sleep(3);
  // Latest payment of Additional Charges On Free Items for 5000 is listed
  await app.assertVisible('xpath=(//div[@role="row"][contains(.,"Additional Charges On Free Items")][contains(.,"5,000.00") or contains(.,"5000.00")])[1]');
  // Open it in detail view
  await app.dblclick('xpath=(//div[@role="row"][contains(.,"Additional Charges On Free Items")][contains(.,"5,000.00") or contains(.,"5000.00")])[1]');
  await app.sleep(3);
  // Del Delete
  await app.press('Delete');
  await app.sleep(1.5);
  // Confirmation: Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  // Voucher Record deleted successfully
  await app.waitText('deleted successfully');
  await app.sleep(3);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.fill('input[placeholder="Search here.."]', 'Additional Charges On Free Items');
  await app.sleep(3);
  // Balance back to the value before
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="Additional Charges On Free Items"]]//div[@col-id="0"][normalize-space(.)="{ctx.lb0}"]', { note: 'Balance back to the value before' });
});
