// TC_CPUR_006: Supplier choose-list opens on Enter in Party Name and shows ledgers to pick
// Source: Downloads/Ten Points Test Cases (2).xlsx, sheet "14-12-2026" (reviewed; Validated Manual Test Steps applied). Verdict: Review - usable
// Old source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, positive, ui, passed
// Preconditions:
//   - Manual steps: Purchase > Bill -> Create -> Enter on Party Name
//   - KB: careportal:296745#0 (Press Enter to select the party. A 'Select Party' window will appear), e2e_scripts/scenarios/purchase.md (supplier choose-list shows Total No of Ledgers)
// Expected:
//   - Select Party window opens (Total No of Ledgers shown); typing jumps to the matching ledger (it becomes the first, highlighted row; the list is not filtered); Enter selects the supplier and moves to Invoice No.
// spec-hash: 9c4df3cf07c8108c
import { test, expect } from '../../lib/fixtures';

test('Supplier choose-list on a new Purchase Bill → QA Mobile Trade → Alt+P → Select Party window with Total No of Ledgers → type QA_Sup → QA_Supplier is the first highlighted row → Enter → Party Name = QA_Supplier → cursor on Invoice No.', { tag: ['@TC_CPUR_006', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_006', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Mobile Trade');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // New Purchase Bill: the cursor starts on Party Name and the 'Select Party' window opens
  await app.press('Alt+p', { note: 'New Purchase Bill: the cursor starts on Party Name and the \'Select Party\' window opens' });
  // 'Select Party' window
  await app.waitText('Select Party', { note: '\'Select Party\' window' });
  // It shows Total No of Ledgers
  await app.waitText('Total No of Ledgers');
  await app.sleep(1.5);
  // Search box
  await app.click('xpath=//ngb-modal-window//input[@id="SearchBox"]', { insideModal: true });
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('S');
  await app.press('u');
  await app.press('p');
  await app.sleep(2);
  await app.assertValue('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Sup');
  // QA_Supplier is listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]');
  // Typing jumps to the matching ledger: QA_Supplier is the first (highlighted) row
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row" and @row-index="0"][.//div[@col-id][normalize-space()="QA_Supplier"]]');
  // Enter selects the supplier
  await app.press('Enter');
  await app.sleep(2.5);
  // Purchase import prompt (shown sometimes)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1);
  // Party Name = QA_Supplier
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Cursor moved to Invoice No.
  await app.assertVisible('input[id^="txtentryNo"]:focus');
  await app.screenshot('TC_CPUR_006');
  await app.cleanup(async () => {
    // Clean-up: Close the serial window if open
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.sleep(3);
    // Close the bill without saving
    await app.closeForm({ optional: true });
    // Yes, exit without saving
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
