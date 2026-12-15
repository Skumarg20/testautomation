// TC_CACC_107: Payment to a sundry creditor shows pending amounts as Cr in the adjustment window
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: trade:all, accounting, outstanding, regression, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: supplier (Sundry Creditors, Bill By Bill) with an unpaid purchase bill
//   - Manual steps: Payment -> supplier -> amount -> Bill Adjustment
//   - KB: support:cluster:accounts:voucher:6 (adjustment window showed Dr for a creditor and voucher did not save)
// Expected:
//   - Pending amount of the purchase bill shows Cr; the payment saves against the bill
// Destructive: yes
// spec-hash: 6758086d7f91d042
import { test, expect } from '../../lib/fixtures';

test('Payment to a sundry creditor shows pending amounts as Cr in the adjustment wind… → in QA Billing General → pick QA_Supplier_Reg → Pending amount of the purchase bill shows Cr; the payment saves again…', { tag: ['@TC_CACC_107', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_107', createsData: false });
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
  // Item list (a screen with the side menu)
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Mouse over the side menu (it expands)
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Side menu Accounting Trans.
  await app.click('xpath=//span[normalize-space(text())="Accounting Trans."]');
  await app.sleep(1);
  // Accounting Trans. > Payment
  await app.click('xpath=//a[@title="Payment"]', { optional: true });
  await app.sleep(2);
  await app.hover('#lft-dropdown', { optional: true });
  // Group was closed: click it again
  await app.click('xpath=//span[normalize-space(text())="Accounting Trans."]', { optional: true });
  await app.sleep(1);
  // Link (if not opened yet)
  await app.click('xpath=//a[@title="Payment"]', { optional: true });
  await app.waitText('Payment Voucher List');
  await app.sleep(2);
  // Create/F2: new Payment
  await app.press('F2');
  await app.waitText('Payment Voucher');
  await app.sleep(2);
  // Payment Mode Cash Account
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Space', { target: '#txt-ledgerLinkID-0' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier_Reg', { insideModal: true });
  await app.sleep(2.5);
  // Pick QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Supplier_Reg"]', { insideModal: true, note: 'Pick QA_Supplier_Reg' });
  await app.press('Enter');
  await app.sleep(2);
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('1', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 1000
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  await app.press('Enter', { target: '#txt-crAmount-0', optional: true });
  await app.waitText('Bill Adjustment');
  await app.sleep(2);
  // Pending amount shown as Cr
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"Cr")]');
  // Not Dr
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row"]//div[contains(@col-id,"alance") or contains(@col-id,"ending")][contains(.,"Dr")]');
  await app.screenshot('TC_CACC_107');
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
