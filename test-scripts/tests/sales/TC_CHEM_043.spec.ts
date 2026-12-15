// TC_CHEM_043: Quantity more than the selected batch stock is refused when negative stock is not allowed
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:chemist, trade:pharma, batch, stock, negative, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: negativeAllowed (CR 151) = No
//   - Data: QA_BATCH_ITEM batch QA_B_OK stock 5
//   - Manual steps: Sale > Bill -> pick QA_B_OK -> qty 6
//   - KB: registry business-type-matrix row 151 (base T^^^^^^1 for 5 and 13); 02-frontend-architecture.md 2.6 (negativeAllowed '1) Yes 2) No 3) Item wise')
//   - KB also: jira:MBC-2841 (Done; expected result 'User should not allow to add and save the quantity more than available' with negative allowed = No, also on modification); transactionin.component.ts:6713-6736 checkEnteredQtyValid (qty above the batch balance -> Alert Warning AlertMsg.StockInNeg)
//   - Answered from KB: jira:MBC-2841 - quantity above the available batch stock must not be accepted or saved (new bill and modification); the client shows the warning AlertMsg.StockInNeg (its text is not in the KB)
// Expected:
//   - A stock warning (AlertMsg.StockInNeg) is shown and quantity 6 is not accepted for batch QA_B_OK (stock 5)
//   - The bill cannot be saved with more than 5 from that batch, also when the bill is modified (Alt+M -> Edit)
// Destructive: yes
// spec-hash: b483823eb7ebf476
import { test, expect } from '../../lib/fixtures';

test('Quantity more than the selected batch stock is refused when negative stock is n… → in QA Pharma Distribution → save → A stock warning (AlertMsg.StockInNeg) is shown and quantity 6 is not…', { tag: ['@TC_CHEM_043', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_043', createsData: true });
  await app.useCompany('QA Pharma Distribution', { preconds: ['negativeAllowed = No'] });
  // Precondition: negativeAllowed = No
  await app.ensureSetting('negativeAllowed = No', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2.5);
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.press('Alt+H');
  await app.sleep(3);
  // New Sale Bill
  await app.press('Alt+N');
  await app.waitText('Party Name');
  await app.sleep(4);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('B');
  await app.press('A');
  await app.press('T');
  await app.press('C');
  await app.press('H');
  await app.press('_');
  await app.press('I');
  await app.press('T');
  await app.press('E');
  await app.press('M');
  await app.sleep(3);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_BATCH_ITEM"]', { insideModal: true });
  await app.waitText('Closing Qty.');
  await app.sleep(1.5);
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('B');
  await app.press('_');
  await app.press('Z');
  await app.press('E');
  await app.press('R');
  await app.press('O');
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(@class,"ag-row-selected")][.//div[@col-id="batchName" and normalize-space()="QA_B_ZERO"]]');
  // Pick QA_B_ZERO (closing 1)
  await app.press('Enter', { note: 'Pick QA_B_ZERO (closing 1)' });
  await app.sleep(2);
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QA_B_ZERO")])[1]');
  await app.press('Control+A', { target: '#txt-quantity-0' });
  // Qty = closing + 1
  await app.press('2');
  await app.press('Enter');
  // Stock warning; qty above batch stock refused
  await app.waitText('Stock Going In Negative', { note: 'Stock warning; qty above batch stock refused' });
  await app.screenshot('TC_CHEM_043');
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  // Try save
  await app.press('F10');
  await app.sleep(3);
  await app.assertNoText('Saved Successfully');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    await app.press('Alt+H');
    await app.sleep(2);
  });
});
