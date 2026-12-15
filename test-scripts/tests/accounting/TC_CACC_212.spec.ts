// TC_CACC_212: A saved single-entry payment reopens for modify in double-entry layout
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p3
// Tags: trade:all, accounting, edit, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: QA_ single-entry payment
//   - KB: reviewer-notes-voucher-web.md (isSingleEntry is never true in modify), voucher-flow.md section 3 mode B (51 -> 52 on edit)
// Expected:
//   - Modify shows the voucher as double entry (party Dr, cash Cr) with the same amount
// Destructive: yes
// spec-hash: 31da3cbd2fbd2b3d
import { test, expect } from '../../lib/fixtures';

test('A saved single-entry payment reopens for modify in double-entry layout → in QA GST Billing General → open Payment → save → Modify shows the voucher as double entry (party Dr, cash Cr) with the…', { tag: ['@TC_CACC_212', '@p3', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_212', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.openScreen('payment');
  await app.sleep(3);
  // Create/F2 on the voucher list (skipped if the new form is already open)
  await app.click('xpath=//button[contains(normalize-space(),"Create")]', { optional: true });
  await app.waitText('Payment Voucher');
  await app.sleep(3);
  // Single Entry
  await app.click('[id^="radio-"]', { optional: true });
  // Payment Mode Cash Account
  await app.press('Enter');
  await app.sleep(1.5);
  // Open ledger list (row 0)
  await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open ledger list (row 0)' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier_Reg', { insideModal: true });
  await app.sleep(2.5);
  // QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('7', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('5', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 750
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  await app.press('Enter', { target: '#txt-crAmount-0', optional: true });
  await app.sleep(2);
  // Bill Adjustment: keep as Advance
  await app.select('#drpRefType', 'Advance', { optional: true, insideModal: true });
  // Save adjustment
  await app.press('F10', { optional: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Save the payment
  await app.click('xpath=//button[contains(normalize-space(),"F10") and contains(normalize-space(),"Save")]');
  await app.sleep(3);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.openScreen('payment');
  await app.sleep(3);
  await app.waitText('Payment Voucher List', { optional: true });
  await app.fill('input[name="SearchBox"]', 'QA_Supplier_Reg');
  await app.sleep(3);
  // Open the payment
  await app.dblclick('xpath=(//div[@role="row"][contains(.,"QA_Supplier_Reg")][contains(.,"750.00")]//div[@col-id="tmp_ledgername"])[1]');
  await app.sleep(3);
  // Modify
  await app.press('F3');
  await app.sleep(3);
  // Double-entry header: Voucher No.
  await app.assertVisible('[id^="txtVoucherNo"]');
  // Dr/Cr grid (double-entry layout)
  await app.assertVisible('#drp-creditOrDebit-0');
  await app.assertText('QA_Supplier_Reg');
  await app.assertText('Cash');
  await app.assertText('750.00');
  await app.screenshot('TC_CACC_212');
  // Close without saving
  await app.press('Escape');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
