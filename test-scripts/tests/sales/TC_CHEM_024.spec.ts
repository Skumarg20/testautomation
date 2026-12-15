// TC_CHEM_024: Sale return and Brk/Exp receive accept an expired batch without the expiry block
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:chemist, trade:pharma, expiry, returns, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Near Expired Items on Billing = Ban; expired items = Ban
//   - Data: QA_BATCH_ITEM batch QA_B_EXP sold earlier to QA_PARTY
//   - Manual steps: Sale > Return (and Brk/Exp Receive) -> party QA_PARTY -> QA_BATCH_ITEM -> pick QA_B_EXP
//   - KB: 09-inventory-barcode-batch-serial.md 2.4 ('Breakage/expiry and return types skip expiry blocking', isDataTypeReturnOrBrkExpIssue(), processinbatch.component.ts:1087)
// Expected:
//   - No expiry ban; the expired batch is added and the return / Brk-Exp entry can be saved
// Destructive: yes
// spec-hash: fdf927c5af770842
import { test, expect } from '../../lib/fixtures';

test('Sale return and Brk/Exp receive accept an expired batch without the expiry block → in QA Pharma Distribution → open Sale Return → No expiry ban; the expired batch is added and the return / Brk-Exp en…', { tag: ['@TC_CHEM_024', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_024', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Near Expired Items on Billing = Ban', 'expired items = Ban'] });
  // Precondition: Near Expired Items on Billing = Ban
  await app.ensureSetting('Near Expired Items on Billing = Ban', { optionalEnv: true });
  // Precondition: expired items = Ban
  await app.ensureSetting('expired items = Ban', { optionalEnv: true });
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
  await app.openScreen('sale_return');
  await app.waitText('Party Name');
  await app.sleep(4);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Close Returns of Bills (manual return)
  await app.click('xpath=//ngb-modal-window//button[contains(@class,"close")]', { optional: true, insideModal: true });
  await app.sleep(2);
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
  await app.press('E');
  await app.press('X');
  await app.press('P');
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(@class,"ag-row-selected")][.//div[@col-id="batchName" and normalize-space()="QA_B_EXP"]]');
  // Pick expired batch QA_B_EXP
  await app.press('Enter', { note: 'Pick expired batch QA_B_EXP' });
  await app.sleep(2);
  await app.assertNoText('Expired!');
  await app.assertNoText('Batch Expired');
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QA_B_EXP")])[1]');
  await app.screenshot('TC_CHEM_024');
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
