// TC_CACC_099: Payment / receipt mode defaults to the mode used in the last voucher
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p3
// Tags: trade:all, accounting, positive, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: save one QA_ receipt with a bank mode; open a new receipt
//   - KB: careportal:308284, careportal:308705 (software picks cash/bank automatically according to the last transaction; Space to change)
// Expected:
//   - The new receipt pre-selects the same bank; Space on the ledger lets the user change it
// Destructive: yes
// spec-hash: 01fb9e21c28a69a9
import { test, expect } from '../../lib/fixtures';

test('Payment / receipt mode defaults to the mode used in the last voucher → in QA Billing General → pick QA_Bank → save → The new receipt pre-selects the same bank; Space on the ledger lets t…', { tag: ['@TC_CACC_099', '@p3', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_099', createsData: true });
  await app.useCompany('QA Billing General');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(2);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New receipt
  await app.press('Alt+r');
  await app.waitText('Receipt Voucher');
  await app.sleep(4);
  // Receipt Mode list
  await app.press('Space');
  await app.waitText('Total No of Ledgers');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Bank', { insideModal: true });
  await app.sleep(2.5);
  // Pick QA_Bank
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Bank"]', { insideModal: true, note: 'Pick QA_Bank' });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Space', { target: '#txt-ledgerLinkID-0' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(2);
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('1', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 10
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  await app.press('F10');
  await app.waitText('Amount will be transfered into Advance');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-adjustmentAmount-0' });
  await app.fill('#txt-adjustmentAmount-0', '10');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('F10');
  await app.sleep(3);
  // Save the receipt
  await app.press('F10');
  await app.waitText('Receipt Voucher Saved Successfully');
  await app.sleep(3);
  // New receipt pre-selects QA_Bank
  await app.assertText('QA_Bank');
  // Mode can be changed
  await app.press('Space');
  await app.waitText('Total No of Ledgers');
  await app.assertText('Cash Account');
  await app.screenshot('TC_CACC_099');
  await app.cleanup(async () => {
    await app.press('Escape');
  });
  await app.sleep(1.5);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.cleanup(async () => {
    await app.press('Escape');
  });
  await app.sleep(1.5);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.cleanup(async () => {
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    // Leave the unsaved form: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Alt+H', { optional: true });
    await app.sleep(2);
    // Leave the unsaved form: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
