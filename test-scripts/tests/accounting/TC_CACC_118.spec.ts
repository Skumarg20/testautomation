// TC_CACC_118: Multi Narration (F8) on stores a separate narration per line
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p3
// Tags: trade:all, accounting, keyboard, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Journal -> F8 Multi Narration -> narration for each Dr/Cr line -> Save -> reopen
//   - Open question: re-checked KB (docs) - no doc on where line narrations appear in ledger / day book.
//   - KB: onedrive Credit_Note_v1.0 Fig 1.3 and GST RCM xlsx (buttons F8 Multi Narration, 'Narration - Multi Off')
// Expected:
//   - Narration box toggles Multi On/Off; each line keeps its own narration after reopen
// Destructive: yes
// spec-hash: 78fe0a65ece2e6cb
import { test, expect } from '../../lib/fixtures';

test('Multi Narration (F8) on stores a separate narration per line → in QA Billing General → pick QA_Exp_Txn → save → Narration box toggles Multi On/Off; each line keeps its own narration…', { tag: ['@TC_CACC_118', '@p3', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_118', createsData: true });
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
  await app.assertText('Narration - Multi Off');
  // F8 Multi Narration
  await app.press('F8');
  await app.sleep(1);
  await app.assertText('Multi On');
  await app.assertNoText('Narration - Multi Off');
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
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Debit 100
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // Line 1 narration
  await app.fill('#remark', 'line 1 QA');
  await app.sleep(1);
  // Line 2: Account
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="ledgerLinkID"]');
  // Open the ledger list
  await app.press('Space', { target: '#txt-ledgerLinkID-1', note: 'Open the ledger list' });
  await app.waitText('Total No of Ledgers');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Exp_BankCharges', { insideModal: true });
  await app.sleep(2.5);
  // Pick QA_Exp_BankCharges
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Exp_BankCharges"]', { insideModal: true, note: 'Pick QA_Exp_BankCharges' });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-drAmount-1' });
  await app.press('5', { target: '#txt-drAmount-1' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-1' });
  await app.sleep(0.3);
  // Debit 50
  await app.press('Enter', { target: '#txt-drAmount-1' });
  await app.sleep(2);
  await app.fill('#remark', 'line 2 QA');
  await app.sleep(1);
  // Line 3: Account
  await app.click('xpath=//div[@row-index="2"]//div[@col-id="ledgerLinkID"]');
  // Open the ledger list
  await app.press('Space', { target: '#txt-ledgerLinkID-2', note: 'Open the ledger list' });
  await app.waitText('Total No of Ledgers');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'Cash', { insideModal: true });
  await app.sleep(2.5);
  // Pick Cash
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Cash"]', { insideModal: true, note: 'Pick Cash' });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-crAmount-2' });
  await app.press('1', { target: '#txt-crAmount-2' });
  await app.sleep(0.3);
  await app.press('5', { target: '#txt-crAmount-2' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-crAmount-2' });
  await app.sleep(0.3);
  // Credit 150
  await app.press('Enter', { target: '#txt-crAmount-2' });
  await app.sleep(2);
  await app.fill('#remark', 'line 3 QA');
  await app.sleep(1);
  // Save
  await app.press('F10');
  await app.waitText('Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  // Leave the unsaved form: Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Journal Voucher List');
  await app.sleep(3);
  // Reopen the journal
  await app.dblclick('xpath=(//div[@role="row"][contains(.,"150.00")])[1]');
  await app.sleep(3);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="ledgerLinkID"]');
  await app.sleep(1);
  // Row 1 has its own narration
  await app.assertValue('#remark', 'line 1 QA');
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="ledgerLinkID"]');
  await app.sleep(1);
  // Row 2 has its own narration
  await app.assertValue('#remark', 'line 2 QA');
  await app.click('xpath=//div[@row-index="2"]//div[@col-id="ledgerLinkID"]');
  await app.sleep(1);
  // Row 3 has its own narration
  await app.assertValue('#remark', 'line 3 QA');
  await app.screenshot('TC_CACC_118');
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
