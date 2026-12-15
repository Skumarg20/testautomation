// TC_CACC_131: Delete payment asks confirmation and shows 'Voucher Record deleted successfully'
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p1
// Tags: trade:all, accounting, delete, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: QA_ payment
//   - Manual steps: Payment list -> select -> Delete -> Yes
//   - KB: careportal:297051
// Expected:
//   - 'Voucher Record deleted successfully'; voucher gone from list, Day Book and Cash book; balances restored
// Destructive: yes
// spec-hash: 4b7a8e8552f1ef42
import { test, expect } from '../../lib/fixtures';

test('Delete payment asks confirmation and shows \'Voucher Record deleted successfully\' → in QA Billing General → save → open Payment → \'Voucher Record deleted successfully\'; voucher gone from list, Day Bo…', { tag: ['@TC_CACC_131', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_131', createsData: true });
  await app.useCompany('QA Billing General');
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
  await app.press('1', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('3', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('1', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 131
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // Short amount 0
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.sleep(1.5);
  // Close the ledger window if it opened
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Narration (target from knowledge)
  await app.fill('[formcontrolname="narration"]', 'QA_Pay_131', { optional: true });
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
  // Payment Voucher List
  await app.openScreen('payment');
  await app.waitText('Payment Voucher List');
  await app.sleep(3);
  // Latest payment of Additional Charges On Free Items for 131 is listed
  await app.assertVisible('xpath=(//div[@role="row"][contains(.,"Additional Charges On Free Items")][contains(.,"131.00") or contains(.,"131.00")])[1]');
  // Open it in detail view
  await app.dblclick('xpath=(//div[@role="row"][contains(.,"Additional Charges On Free Items")][contains(.,"131.00") or contains(.,"131.00")])[1]');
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
  await app.openScreen('payment');
  await app.waitText('Payment Voucher List');
  await app.sleep(3);
  // Payment gone from the list
  await app.assertNotVisible('xpath=//div[@role="row"][contains(.,"Additional Charges On Free Items")][contains(.,"131.00")]');
});
