// TC_SALE_326: Additional ledger
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-059 (Ajay row 59)
//   - Group: Additional charges
//   - Manual steps: select ledger as additional charges->add additional charges
//   - Data: QA_Item_GST12 batch QAB1; party QA_Party_Interstate; expense ledgers Freight - Inward and commission (already in the company)
//   - Needs: any trade (no setting change needed: the cursor reaches Additional Details by clicking the line)
// Expected:
//   - should be able to add more charges and invoice should calculate
// spec-hash: b3498cda7e13c761
import { test, expect } from '../../lib/fixtures';

test('Additional ledger → in QA Pharma Distribution → should be able to add more charges and invoice should calculate', { tag: ['@TC_SALE_326', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_326', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Pharma Distribution');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Shortcut: new Sale Bill
  await app.press('Alt+N');
  await app.waitText('Party Name');
  await app.sleep(4);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party QA_Party_Interstate
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type the item
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('2');
  await app.sleep(3);
  // Item row
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Batch window (when shown): QAB1
  await app.press('Enter', { target: 'xpath=//ngb-modal-window//div[@col-id="batchName"][normalize-space()="QAB1"]', optional: true, note: 'Batch window (when shown): QAB1' });
  await app.sleep(1.5);
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  // Quantity 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1.5);
  // Free -> Sale Rate
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  // Rate 100.00 accepted
  await app.press('Enter');
  await app.sleep(2);
  // 'Update Change Rate' popup, if shown: Don't Store
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true });
  // Invoice Value 100.00 before charges
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"Invoice Value")]/parent::*[contains(.,"100.00")]');
  // Leave the grid cell
  await app.press('Escape');
  await app.sleep(1);
  // First empty line of Additional Details
  await app.click('xpath=//div[@col-id="ledgerLinkID" and @role="gridcell"][normalize-space()=""]');
  await app.sleep(1);
  await app.assertVisible('#txt-ledgerLinkID-2:focus');
  // Space opens Select Expense
  await app.press('Space', { note: 'Space opens Select Expense' });
  await app.waitText('Select Expense');
  await app.sleep(1);
  // Ledger Freight - Inward
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Freight - Inward"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  // Cursor on %
  await app.assertVisible('#txt-percentage-2:focus');
  // No %: go to amount
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-amount-2:focus');
  await app.press('Control+A');
  // Amount 50
  await app.press('5');
  await app.press('0');
  await app.sleep(0.5);
  await app.assertValue('#txt-amount-2', '50');
  await app.press('Enter');
  await app.sleep(2);
  // Freight - Inward 50.00 added
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="Freight - Inward"]][contains(.,"50.00")]');
  // Invoice Value 100 + 50 = 150.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"Invoice Value")]/parent::*[contains(.,"150.00")]');
  // Cursor on the next charge line
  await app.assertVisible('#txt-ledgerLinkID-3:focus');
  // Space opens Select Expense
  await app.press('Space', { note: 'Space opens Select Expense' });
  await app.waitText('Select Expense');
  await app.sleep(1);
  // Ledger commission
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="commission"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  // Cursor on %
  await app.assertVisible('#txt-percentage-3:focus');
  await app.press('Control+A');
  // 10 %
  await app.press('1');
  await app.press('0');
  await app.sleep(0.5);
  await app.press('Enter');
  await app.sleep(2);
  // 10 % of 100.00 = 10
  await app.assertValue('#txt-amount-3', '10');
  await app.press('Enter');
  await app.sleep(2);
  // commission 10 % = 10.00 added
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="commission"]][contains(.,"10.00")]');
  // Invoice Value 100 + 50 + 10 = 160.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"Invoice Value")]/parent::*[contains(.,"160.00")]');
  await app.screenshot('TC_SALE_326');
  await app.cleanup(async () => {
    // Leave the bill (Esc)
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2.5);
    // Close the party list of the next bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill, if still open
    await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
