// TC_CACC_257: Del key in voucher detail view asks confirmation before deleting
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: trade:all, accounting, delete, keyboard, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: QA_ receipt
//   - Manual steps: open the receipt from the list (detail view) -> Del -> No; then Del -> Yes
//   - KB: voucher-flow.md 7 Delete (Del in detail view checks ReadOnly, cleared PDC receipt, cleared cheque, transaction lock, asks for confirmation)
// Expected:
//   - No keeps the voucher; Yes deletes it with 'Voucher Record deleted successfully'
// Destructive: yes
// spec-hash: 7cdfb8d96d22f7b6
import { test, expect } from '../../lib/fixtures';

test('Del key in voucher detail view asks confirmation before deleting → in QA Billing General → save → open Receipt → No keeps the voucher; Yes deletes it with \'Voucher Record deleted suc…', { tag: ['@TC_CACC_257', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_257', createsData: true });
  await app.useCompany('QA Billing General');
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
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'Additional Charges On Free Items', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Additional Charges On Free Items"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('2', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('5', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('7', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 257
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // Short amount 0
  await app.press('Enter', { target: '#txt-crAmount-0' });
  // Close the ledger window if it opened
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Narration (target from knowledge)
  await app.fill('[formcontrolname="narration"]', 'QA_Rcpt_257', { optional: true });
  // Save the receipt
  await app.press('F10');
  await app.waitText('Receipt Voucher Saved Successfully');
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Receipt Voucher List
  await app.openScreen('receipt');
  await app.waitText('Receipt Voucher List');
  await app.sleep(3);
  // Latest receipt of Additional Charges On Free Items for 257 is listed
  await app.assertVisible('xpath=(//div[@role="row"][contains(.,"Additional Charges On Free Items")][contains(.,"257.00") or contains(.,"257.00")])[1]');
  // Open it in detail view
  await app.dblclick('xpath=(//div[@role="row"][contains(.,"Additional Charges On Free Items")][contains(.,"257.00") or contains(.,"257.00")])[1]');
  await app.sleep(3);
  // Del
  await app.press('Delete');
  await app.sleep(1.5);
  // Delete confirmation box
  await app.waitText('Are you sure');
  await app.screenshot('confirm_box');
  // No
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { insideModal: true });
  await app.sleep(2);
  // No: nothing deleted
  await app.assertNoText('Voucher Record deleted successfully');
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
  await app.openScreen('receipt');
  await app.waitText('Receipt Voucher List');
  await app.sleep(3);
  // Receipt gone from the list
  await app.assertNotVisible('xpath=//div[@role="row"][contains(.,"Additional Charges On Free Items")][contains(.,"257.00")]');
});
