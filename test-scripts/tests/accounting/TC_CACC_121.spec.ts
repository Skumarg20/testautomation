// TC_CACC_121: Single entry voucher needs a non-zero Dr total; double entry needs both totals non-zero
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: trade:all, accounting, negative, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room > Is double entry required = Yes (setting 4071; crawl: Yes)
//   - Manual steps: Payment single entry with 0 total -> Save; Payment double entry with Dr 100 and no Cr -> Save
//   - KB: reviewer-notes-voucher-web.md (single entry needs a non-zero Dr total; double entry needs both totals non-zero and Dr = Cr)
// Expected:
//   - Both saves are refused; nothing is posted
// Destructive: yes
// spec-hash: 455976b51a47073c
import { test, expect } from '../../lib/fixtures';

test('Single entry voucher needs a non-zero Dr total; double entry needs both totals… → in QA GST Billing General → set Is double entry required = Yes → Both saves are refused; nothing is posted', { tag: ['@TC_CACC_121', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_121', createsData: true });
  await app.useCompany('QA GST Billing General', { preconds: ['Is double entry required = Yes'] });
  // Precondition: Is double entry required = Yes
  await app.ensureSetting('Is double entry required = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.setSetting('Is double entry required = Yes');
  await app.openScreen('payment');
  await app.sleep(3);
  // Create/F2 on the voucher list (skipped if the new form is already open)
  await app.click('xpath=//button[contains(normalize-space(),"Create")]', { optional: true });
  await app.waitText('Payment Voucher');
  await app.sleep(3);
  // Single Entry
  await app.click('[id^="radio-"]', { optional: true });
  await app.sleep(1.5);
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
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 0
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // F10 / End: save
  await app.press('F10');
  await app.sleep(2);
  await app.assertNoText('Saved Successfully');
  // Form still open (not saved)
  await app.assertVisible('#txt-ledgerLinkID-0');
  await app.screenshot('TC_CACC_121_single');
  await app.press('Escape');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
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
  // Double Entry
  await app.click('[id^="radio1-"]');
  await app.sleep(2);
  // Row 1 Cr./Dr. = Dr
  await app.select('#drp-creditOrDebit-0', 'Dr');
  await app.sleep(1);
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
  await app.press('1', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Dr 100 (Cr side empty)
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // close Bill Adjustment if it opened
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // F10 / End: save
  await app.press('F10');
  await app.sleep(2);
  await app.assertNoText('Saved Successfully');
  // Form still open (not saved)
  await app.assertVisible('#txt-ledgerLinkID-0');
  await app.screenshot('TC_CACC_121');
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
