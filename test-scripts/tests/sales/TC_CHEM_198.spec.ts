// TC_CHEM_198: Regression MBC-5470: batch expiring years ahead is not flagged near-expiry
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, trade:pharma, expiry, regression, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Near Expiry Days = 90
//   - Data: batch expiry 02/2028 (well beyond 90 days)
//   - Manual steps: Sale > Bill -> pick the batch
//   - KB: jira:MBC-5470 (near-expiry indication shown for an item with expiry 02-2028 and 90 days; Done)
// Expected:
//   - No near-expiry indication
// Destructive: yes
// spec-hash: 1902509863162b46
import { test, expect } from '../../lib/fixtures';

test('Regression MBC-5470: batch expiring years ahead is not flagged near-expiry → in QA Pharma Distribution → set Near Expiry Days = 90 → No near-expiry indication', { tag: ['@TC_CHEM_198', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_198', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Near Expiry Days = 90'] });
  // Precondition: Near Expiry Days = 90
  await app.ensureSetting('Near Expiry Days = 90', { optionalEnv: true });
  // Precondition
  await app.ensureSetting('Near Expiry Days = 90', { optional: true });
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
  await app.press('O');
  await app.press('K');
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(@class,"ag-row-selected")][.//div[@col-id="batchName" and normalize-space()="QA_B_OK"]]');
  await app.screenshot('TC_CHEM_198_batch');
  // Pick QA_B_OK (exp 12-2028)
  await app.press('Enter', { note: 'Pick QA_B_OK (exp 12-2028)' });
  await app.sleep(2);
  // No near-expiry warning
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Confirmation")]');
  await app.assertNoText('Near Expiry');
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QA_B_OK")])[1]');
  // Item added normally
  await app.assertVisible('#txt-quantity-0:focus');
  await app.screenshot('TC_CHEM_198');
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
