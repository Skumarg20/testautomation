// TC_CACC_119: Cheque instrument in a bank receipt needs a cheque number of at least 6 characters
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p1
// Tags: trade:all, accounting, banking, boundary, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Receipt -> bank mode -> Instrument Type Cheque -> Instrument No. '12345' -> Save; then '123456'
//   - KB: reviewer-notes-voucher-web.md (cheque lines instype 2 in Receipt/Payment/Contra need a cheque no of 6+ characters, India only)
// Expected:
//   - 5 characters is refused; 6 characters saves
// Destructive: yes
// spec-hash: 870cd7d12db7404b
import { test, expect } from '../../lib/fixtures';

test('Cheque instrument in a bank receipt needs a cheque number of at least 6 charact… → in QA Billing General → pick QA_Bank_1 → pick QA_Party_Debtor → save → 5 characters is refused; 6 characters saves', { tag: ['@TC_CACC_119', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_119', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+r');
  await app.waitText('Receipt Voucher');
  await app.sleep(4);
  // Receipt Mode list
  await app.press('Space');
  await app.waitText('Ledger Master');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Bank_1', { insideModal: true });
  await app.sleep(2.5);
  // Pick QA_Bank_1
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Bank_1"]', { insideModal: true, note: 'Pick QA_Bank_1' });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Space', { target: '#txt-ledgerLinkID-0' });
  await app.waitText('Ledger Master');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('1', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  await app.press('Enter', { target: '#txt-crAmount-0', optional: true });
  await app.sleep(1.5);
  // Bill Adjustment: on account
  await app.press('F10', { optional: true });
  await app.sleep(1.5);
  // Inst. Type Cheque
  await app.select('#txt-instype-0', 'Cheque');
  // 5 characters
  await app.fill('#txt-insno-0', '12345');
  await app.press('F10');
  await app.sleep(2);
  // Refused with 12345
  await app.assertNoText('Receipt Voucher Saved Successfully');
  await app.fill('#txt-insno-0', '123456');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { optional: true, insideModal: true });
  await app.press('F10');
  // Create cheque book? No
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { optional: true, insideModal: true });
  await app.waitText('Receipt Voucher Saved Successfully');
  await app.screenshot('TC_CACC_119');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
