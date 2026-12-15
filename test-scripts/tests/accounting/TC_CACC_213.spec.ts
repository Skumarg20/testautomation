// TC_CACC_213: Online Payment (double entry) menu opens the payment in double-entry mode
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p3
// Tags: trade:all, accounting, navigation, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Open question: re-checked KB - careportal:307475 enables Double Entry via a setting in the Payment voucher; the 'Online Payment' menu caption per trade is not documented.
//   - KB: menu-master/voucher-entry-modes.md (menu rows Payment single, Online Payment double, Receipt single); careportal:307475#0 ('Double Entry Required' = Yes in Payment Voucher)
// Expected:
//   - The menu opens Payment with the double-entry layout
// Destructive: yes
// spec-hash: 83d49b94c0fe5cc6
import { test, expect } from '../../lib/fixtures';

test('Online Payment (double entry) menu opens the payment in double-entry mode → in QA Billing General → set Is double entry required = Yes → The menu opens Payment with the double-entry layout', { tag: ['@TC_CACC_213', '@p3', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_213', createsData: false });
  await app.useCompany('QA Billing General');
  // Shows the Single / Double radio
  await app.setSetting('Is double entry required = Yes');
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  await app.click('xpath=//span[normalize-space(text())="Accounting Trans."]');
  await app.sleep(1);
  // Menu has Online Payment
  await app.assertVisible('xpath=//a[@title="Online Payment"]');
  await app.click('xpath=//a[@title="Online Payment"]');
  await app.sleep(2);
  // Create (if a list opened)
  await app.press('F2', { optional: true });
  await app.waitText('Payment Voucher');
  await app.sleep(2);
  // Double-entry layout: Voucher No.
  await app.assertVisible('[formcontrolname="voucherNo"]');
  // Cr/Dr column
  await app.assertVisible('xpath=//div[@col-id="creditOrDebit"]');
  // Line 1: Account
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="ledgerLinkID"]');
  // Open the ledger list
  await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open the ledger list' });
  await app.waitText('Total No of Ledgers');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier_Reg', { insideModal: true });
  await app.sleep(2.5);
  // Pick QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Supplier_Reg"]', { insideModal: true, note: 'Pick QA_Supplier_Reg' });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('5', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Dr 500
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // Skip bill adjustment if it opened
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  // Line 2: Account
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="ledgerLinkID"]');
  // Open the ledger list
  await app.press('Space', { target: '#txt-ledgerLinkID-1', note: 'Open the ledger list' });
  await app.waitText('Total No of Ledgers');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Bank_1', { insideModal: true });
  await app.sleep(2.5);
  // Pick QA_Bank_1
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Bank_1"]', { insideModal: true, note: 'Pick QA_Bank_1' });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-crAmount-1' });
  await app.press('5', { target: '#txt-crAmount-1' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-crAmount-1' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-crAmount-1' });
  await app.sleep(0.3);
  // Cr 500
  await app.press('Enter', { target: '#txt-crAmount-1' });
  await app.sleep(2);
  // Bank-payment popup opens on the balanced last cell
  await app.assertVisible('xpath=//ngb-modal-window');
  await app.screenshot('TC_CACC_213');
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
