// TC_CACC_126: Consecutive receipts get consecutive voucher numbers, never the same number (MB-27081)
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p1
// Tags: trade:all, accounting, numbering, regression, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: save three QA_ receipts one after another
//   - KB: support:MB-27081 (same bill no generated for receipts), support:cluster:accounts:voucher:5 (voucher number not auto generated)
// Expected:
//   - Each receipt has a new auto number in sequence; no two share a number
// Destructive: yes
// spec-hash: 8f64d8e3026a8ccb
import { test, expect } from '../../lib/fixtures';

test('Consecutive receipts get consecutive voucher numbers, never the same number (MB… → in QA Billing General → pick QA_Pg_12 → save → Each receipt has a new auto number in sequence; no two share a number', { tag: ['@TC_CACC_126', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_126', createsData: true });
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
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_12', { insideModal: true });
  await app.sleep(2.5);
  // Pick QA_Pg_12
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_12"]', { insideModal: true, note: 'Pick QA_Pg_12' });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('1', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 10
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // Short amount 0
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // No bill ticked: amount on account
  await app.press('F10');
  await app.sleep(2);
  // Advance: Proceed
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed" or normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Narration
  await app.fill('#remark', 'QA rcpt 1 126', { optional: true });
  // Voucher No.
  await app.readValue('[formcontrolname="voucherNo"]', 'v1');
  // Save
  await app.press('F10');
  await app.waitText('Receipt Voucher Saved Successfully');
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
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_12', { insideModal: true });
  await app.sleep(2.5);
  // Pick QA_Pg_12
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_12"]', { insideModal: true, note: 'Pick QA_Pg_12' });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('1', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('1', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 11
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // Short amount 0
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // No bill ticked: amount on account
  await app.press('F10');
  await app.sleep(2);
  // Advance: Proceed
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed" or normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Narration
  await app.fill('#remark', 'QA rcpt 2 126', { optional: true });
  // Voucher No.
  await app.readValue('[formcontrolname="voucherNo"]', 'v2');
  // Save
  await app.press('F10');
  await app.waitText('Receipt Voucher Saved Successfully');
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
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_12', { insideModal: true });
  await app.sleep(2.5);
  // Pick QA_Pg_12
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_12"]', { insideModal: true, note: 'Pick QA_Pg_12' });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('1', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('2', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 12
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // Short amount 0
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(1.5);
  // No bill ticked: amount on account
  await app.press('F10');
  await app.sleep(2);
  // Advance: Proceed
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed" or normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Narration
  await app.fill('#remark', 'QA rcpt 3 126', { optional: true });
  // Voucher No.
  await app.readValue('[formcontrolname="voucherNo"]', 'v3');
  // Save
  await app.press('F10');
  await app.waitText('Receipt Voucher Saved Successfully');
  await app.sleep(2);
  // Second receipt number = first + 1
  await app.assertSame('{ctx.v2}', '{ctx.v1+1}');
  // Third receipt number = first + 2
  await app.assertSame('{ctx.v3}', '{ctx.v1+2}');
  await app.screenshot('TC_CACC_126');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
