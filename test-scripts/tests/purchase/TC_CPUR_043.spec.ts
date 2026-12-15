// TC_CPUR_043: 'Billing rate greater then M.R.P on purchase' = No refuses an MRP below Rate B / Rate C
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, settings, negative, rates, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room > Billing rate greater then M.R.P on purchase = No (setting 4163, default No)
//   - Manual steps: purchase bill -> rates window -> Rate B 120 -> MRP 100
//   - KB: transactioninbatch.component.ts:1008-1027 rateValidation, registry setting 4163
// Expected:
//   - Field error 'M.R.P should be greater than or equal to Rate B.' (or '... Rate C.'); the row cannot be accepted
//   - With Yes the lower MRP is accepted
// Destructive: yes
// spec-hash: 7cb418e4e601a4db
import { test, expect } from '../../lib/fixtures';

test('\'Billing rate greater then M.R.P on purchase\' = No refuses an MRP below Rate B… → in QA GST Chemist → Field error \'M.R.P should be greater than or equal to Rate B.\' (or \'…', { tag: ['@TC_CPUR_043', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_043', createsData: false });
  await app.useCompany('QA GST Chemist', { preconds: ['Billing rate greater then M.R.P on purchase = No'] });
  // Precondition: Billing rate greater then M.R.P on purchase = No
  await app.ensureSetting('Billing rate greater then M.R.P on purchase = No', { optionalEnv: true });
  await app.setSetting('Billing rate greater then M.R.P on purchase = No');
  // Shortcut Alt+P: new Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true, note: 'Pick QA_Supplier_Reg' });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { insideModal: true });
  await app.sleep(2);
  // Supplier invoice no.
  await app.fill('[formcontrolname="entryNo"]', 'QA-CPUR-043');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('#txt-itemLinkID-0');
  // Type QA_Item_GST12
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
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('#txt-batchLinkID-0');
  // Batch QAB043
  await app.press('Q', { note: 'Batch QAB043' });
  await app.press('A');
  await app.press('B');
  await app.press('0');
  await app.press('4');
  await app.press('3');
  await app.press('Enter');
  await app.sleep(1);
  // Expiry 12/28
  await app.press('1');
  await app.press('2');
  await app.press('2');
  await app.press('8');
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-quantity-0');
  // Qty 10
  await app.press('1');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Free: none
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.press('Control+a');
  // Rate 100
  await app.press('1');
  await app.press('0');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-discount1-0');
  await app.press('Control+a');
  await app.press('Enter');
  // Batch Details window
  await app.waitText('Batch Details', { note: 'Batch Details window' });
  await app.sleep(1);
  // Rate B 120
  await app.fill('input[id^="txtrateB"]', '120');
  // M.R.P. 100
  await app.fill('#txtmrp', '100');
  await app.press('Enter', { target: '#txtmrp' });
  await app.sleep(1.5);
  // M.R.P should be greater than or equal to Rate B/C.
  await app.waitText('M.R.P should be greater than or equal to Rate');
  // Window still open: row not accepted
  await app.assertVisible('#txtmrp');
  // Rate B 90
  await app.fill('input[id^="txtrateB"]', '90');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter', { optional: true });
  await app.sleep(2);
  // Row accepted
  await app.assertVisible('#txt-itemLinkID-1');
  await app.screenshot('TC_CPUR_043');
  // Esc Close on the unsaved bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.waitText('without saving');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  await app.cleanup(async () => {
    // Leave any unsaved bill
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
