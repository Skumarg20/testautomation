// TC_CACC_223: Changing Dr/Cr on a journal line fills the balancing amount
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p3
// Tags: trade:all, accounting, calculation, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Journal -> Dr expense 250 -> next line Cr
//   - KB: reviewer-notes-voucher-web.md part 6 (Dr/Cr change fills the balancing amount)
// Expected:
//   - Cr line pre-fills 250; footer totals equal
// Destructive: yes
// spec-hash: d3f43510dd620f3d
import { test, expect } from '../../lib/fixtures';

test('Changing Dr/Cr on a journal line fills the balancing amount → in QA GST Billing General → open Journal → pick QA_Party_Debtor → Cr line pre-fills 250; footer totals equal', { tag: ['@TC_CACC_223', '@p3', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_223', createsData: false });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.openScreen('journal');
  await app.sleep(3);
  // Create/F2 on the voucher list (skipped if the new form is already open)
  await app.click('xpath=//button[contains(normalize-space(),"Create")]', { optional: true });
  await app.waitText('Journal Voucher');
  await app.sleep(3);
  // Row 1 Cr./Dr. = Dr
  await app.select('#drp-creditOrDebit-0', 'Dr');
  await app.sleep(1);
  // Open ledger list (row 0)
  await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open ledger list (row 0)' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'Cash Account', { insideModal: true });
  await app.sleep(2.5);
  // Cash Account
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Cash Account"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('2', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('5', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Line 1 Dr 250
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // Row 2 Cr./Dr. = Cr
  await app.select('#drp-creditOrDebit-1', 'Cr');
  await app.sleep(1);
  await app.sleep(1);
  // Line 2 pre-filled with the balancing 250
  await app.assertValue('#txt-crAmount-1', '250.00');
  // Open ledger list (row 1)
  await app.press('Space', { target: '#txt-ledgerLinkID-1', note: 'Open ledger list (row 1)' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  // QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  // Footer Dr total = Cr total = 250.00
  await app.assertText('250.00');
  await app.assertNoText('Saved Successfully');
  await app.screenshot('TC_CACC_223');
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
