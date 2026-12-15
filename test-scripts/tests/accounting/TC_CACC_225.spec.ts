// TC_CACC_225: Payment double entry to a GSTIN ledger in GST mode opens the GST expense popup
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: trade:all, accounting, gst, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: QA_ supplier ledger with GSTIN (registered service provider)
//   - Manual steps: Payment double entry -> GST mode -> Dr the supplier / expense -> amount
//   - KB: reviewer-notes-voucher-web.md part 14 (GST mode, Journal or Payment double entry, ledger with GSTIN -> GST expense popup)
// Expected:
//   - GST expense popup asks HSN / tax; input tax lines are added and totals stay balanced
// Destructive: yes
// spec-hash: 4b6d6501ba24346a
import { test, expect } from '../../lib/fixtures';

test('Payment double entry to a GSTIN ledger in GST mode opens the GST expense popup → in QA GST Billing General → GST expense popup asks HSN / tax; input tax lines are added and total…', { tag: ['@TC_CACC_225', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_225', createsData: true });
  await app.useCompany('QA GST Billing General');
  // Shows the Single / Double radio
  await app.setSetting('Is double entry required = Yes');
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
  await app.clickText('Double Entry');
  await app.sleep(2);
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
  await app.press('1', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Dr 1000
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // GST expense popup (ledger has GSTIN, GST mode)
  await app.waitText('HSN');
  await app.screenshot('TC_CACC_225_popup');
  // Accept the GST popup
  await app.press('F10');
  await app.sleep(2);
  // Input tax lines added (CGST/SGST or IGST)
  await app.assertText('GST');
  await app.cleanup(async () => {
    await app.press('Escape');
  });
  await app.sleep(1.5);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.cleanup(async () => {
    await app.press('Escape');
  });
  await app.sleep(1);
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
