// TC_CACC_117: Narration is stored up to 600 characters; longer text is cut to 600
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p3
// Tags: trade:all, accounting, boundary, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Journal with 650-character narration -> Save -> reopen
//   - KB: voucher-flow.md 6.1 step 8 (narration cut to 600)
// Expected:
//   - Saved narration has 600 characters; 600 exactly is kept whole
// Destructive: yes
// spec-hash: b4ed5b71b4331477
import { test, expect } from '../../lib/fixtures';

test('Narration is stored up to 600 characters; longer text is cut to 600 → in QA Billing General → pick QA_Exp_Txn → save → Saved narration has 600 characters; 600 exactly is kept whole', { tag: ['@TC_CACC_117', '@p3', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_117', createsData: true });
  await app.useCompany('QA Billing General');
  // Item list (a screen with the side menu)
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Mouse over the side menu (it expands)
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Side menu Accounting Trans.
  await app.click('xpath=//span[normalize-space(text())="Accounting Trans."]');
  await app.sleep(1);
  // Accounting Trans. > Journal
  await app.click('xpath=//a[@title="Journal"]', { optional: true });
  await app.sleep(2);
  await app.hover('#lft-dropdown', { optional: true });
  // Group was closed: click it again
  await app.click('xpath=//span[normalize-space(text())="Accounting Trans."]', { optional: true });
  await app.sleep(1);
  // Link (if not opened yet)
  await app.click('xpath=//a[@title="Journal"]', { optional: true });
  await app.waitText('Journal Voucher List');
  await app.sleep(2);
  // Create/F2: new Journal
  await app.press('F2');
  await app.waitText('Journal Voucher');
  await app.sleep(2);
  // Line 1: Account
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="ledgerLinkID"]');
  // Open the ledger list
  await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open the ledger list' });
  await app.waitText('Total No of Ledgers');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Exp_Txn', { insideModal: true });
  await app.sleep(2.5);
  // Pick QA_Exp_Txn
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Exp_Txn"]', { insideModal: true, note: 'Pick QA_Exp_Txn' });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('1', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Debit 10
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // Line 2: Account
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="ledgerLinkID"]');
  // Open the ledger list
  await app.press('Space', { target: '#txt-ledgerLinkID-1', note: 'Open the ledger list' });
  await app.waitText('Total No of Ledgers');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'Cash', { insideModal: true });
  await app.sleep(2.5);
  // Pick Cash
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Cash"]', { insideModal: true, note: 'Pick Cash' });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-crAmount-1' });
  await app.press('1', { target: '#txt-crAmount-1' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-crAmount-1' });
  await app.sleep(0.3);
  // Credit 10
  await app.press('Enter', { target: '#txt-crAmount-1' });
  await app.sleep(2);
  // Narration of 650 chars
  await app.fill('#remark', 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA');
  // Save
  await app.press('F10');
  // Saves without an error
  await app.waitText('Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Journal Voucher List');
  await app.sleep(3);
  // Reopen the journal
  await app.dblclick('xpath=(//div[@role="row"][contains(.,"10.00")])[1]');
  await app.sleep(3);
  // Stored narration = 600 characters
  await app.assertValue('#remark', 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA');
  await app.press('Escape');
  await app.sleep(1.5);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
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
  // Accounting Trans. > Journal
  await app.click('xpath=//a[@title="Journal"]', { optional: true });
  await app.sleep(2);
  await app.hover('#lft-dropdown', { optional: true });
  // Group was closed: click it again
  await app.click('xpath=//span[normalize-space(text())="Accounting Trans."]', { optional: true });
  await app.sleep(1);
  // Link (if not opened yet)
  await app.click('xpath=//a[@title="Journal"]', { optional: true });
  await app.waitText('Journal Voucher List');
  await app.sleep(2);
  // Create/F2: new Journal
  await app.press('F2');
  await app.waitText('Journal Voucher');
  await app.sleep(2);
  // Line 1: Account
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="ledgerLinkID"]');
  // Open the ledger list
  await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open the ledger list' });
  await app.waitText('Total No of Ledgers');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Exp_Txn', { insideModal: true });
  await app.sleep(2.5);
  // Pick QA_Exp_Txn
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Exp_Txn"]', { insideModal: true, note: 'Pick QA_Exp_Txn' });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('1', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Debit 10
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // Line 2: Account
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="ledgerLinkID"]');
  // Open the ledger list
  await app.press('Space', { target: '#txt-ledgerLinkID-1', note: 'Open the ledger list' });
  await app.waitText('Total No of Ledgers');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'Cash', { insideModal: true });
  await app.sleep(2.5);
  // Pick Cash
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Cash"]', { insideModal: true, note: 'Pick Cash' });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-crAmount-1' });
  await app.press('1', { target: '#txt-crAmount-1' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-crAmount-1' });
  await app.sleep(0.3);
  // Credit 10
  await app.press('Enter', { target: '#txt-crAmount-1' });
  await app.sleep(2);
  // Narration of 600 chars
  await app.fill('#remark', 'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB');
  // Save
  await app.press('F10');
  // Saves without an error
  await app.waitText('Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Journal Voucher List');
  await app.sleep(3);
  // Reopen the journal
  await app.dblclick('xpath=(//div[@role="row"][contains(.,"10.00")])[1]');
  await app.sleep(3);
  // Stored narration = 600 characters
  await app.assertValue('#remark', 'BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB');
  await app.press('Escape');
  await app.sleep(1.5);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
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
  await app.screenshot('TC_CACC_117');
});
