// TC_CACC_108: Pending receivable in the Bill Adjustment window equals the party outstanding
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p1
// Tags: trade:all, accounting, outstanding, reconcile, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: party with several bills, a credit note and a partial receipt
//   - KB: support:cluster:accounts:voucher:5 (adjustment window showed 13k against a pending 18,809)
// Expected:
//   - Sum of Balance Amt. in the window equals the party's Outstanding Receivable total
// Destructive: yes
// spec-hash: 6ecce565088468c4
import { test, expect } from '../../lib/fixtures';

test('Pending receivable in the Bill Adjustment window equals the party outstanding → in QA Billing General → pick QA_Party_Debtor → Sum of Balance Amt. in the window equals the party\'s Outstanding Rece…', { tag: ['@TC_CACC_108', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_108', createsData: false });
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
  // Party Wise Outstanding
  await app.press('Alt+o');
  await app.waitText('QA_Party_Debtor');
  await app.sleep(3);
  // Party outstanding
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="LedgerName" and normalize-space(.)="QA_Party_Debtor"]]//div[@col-id="Outstanding" or @col-id="Balance" or @col-id="Amount"][1]', 'os');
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
  // Cash Account
  await app.press('Enter');
  await app.sleep(1.5);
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
  // Amount 1
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.waitText('Bill Adjustment');
  await app.sleep(2);
  // Total pending in the window
  await app.readValue('xpath=//ngb-modal-window//*[contains(normalize-space(text()),"Pending") or contains(normalize-space(text()),"Total")]/following::*[contains(.,".")][1]', 'pend');
  // Window pending total = party outstanding
  await app.assertSame('{ctx.os}', '{ctx.pend}');
  await app.screenshot('TC_CACC_108');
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
