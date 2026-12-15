// TC_GRBI_051: Grocery: credit party without its own sale rate is billed at Rate-A, not M.R.P
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:grocery, price-level, unverified, app_defect
// Preconditions:
//   - Settings: CR 4113 Default Billing Rate = M.R.P. (checked in Sale Bill Setting > Advance); Rate From = Batchwise; Ask Party in Retail Billing set to Ask on Spacebar by the steps so a party can be picked, back to Don't Ask
//   - Data: existing Sundry Debtor QA_Party_Debtor (no Sale Rate seen on its Modify Party form); existing QA_Item_GST12 M.R.P 120.00, Rate-A 100.00
//   - Manual steps: Sale > Bill -> party QA_Party_Debtor -> item -> Qty 2
//   - KB: dataCalculation.ts:3094 / Pos.businesslogic.ts:2135-2138 (RatePickBatchWise: non-cash ledger without SalesRate -> 5 = A-Rate)
// Expected:
//   - Rate = 100.00 (Rate-A); Amount = 200.00 (item M.R.P 120, Rate-A 100)
// Known issue: yes
// Destructive: yes
// spec-hash: 7fd64016cad5521b
import { test, expect } from '../../lib/fixtures';

test('Grocery: credit party without its own sale rate is billed at Rate-A, not M.R.P → in QA Grocery → pick QA_Party_Debtor → Rate = 100.00 (Rate-A); Amount = 200.00 (item M.R.P 120, Rate-A 100)', { tag: ['@TC_GRBI_051', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_051', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Grocery', { preconds: ['CR 4113 Default Billing Rate = M.R.P', 'Rate From = Batchwise'] });
  // Precondition: CR 4113 Default Billing Rate = M.R.P
  await app.ensureSetting('CR 4113 Default Billing Rate = M.R.P', { optionalEnv: true });
  // Precondition: Rate From = Batchwise
  await app.ensureSetting('Rate From = Batchwise', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(6);
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Basic Setting', { insideModal: true });
  // Ask Party in Retail Billing = Ask on Spacebar
  await app.select('#txtaskpartyinretailbilling', 'Ask on Spacebar');
  await app.sleep(2);
  await app.assertValue('#txtaskpartyinretailbilling', 'Ask on Spacebar');
  await app.press('Escape');
  await app.sleep(3);
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Advance Setting', { insideModal: true });
  // Default Billing Rate = M.R.P. (grocery default)
  await app.assertValue('#DefaultBillingRate', 'M.R.P.');
  await app.press('Escape');
  await app.sleep(2);
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Space', { target: '[formcontrolname="ledgerName"]' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.fill('input#SearchBox', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2);
  // Credit party QA_Party_Debtor (no own sale rate)
  await app.press('Enter', { target: 'input#SearchBox' });
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // First product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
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
  // M.R.P 120, Rate-A 100
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  await app.press('Enter');
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  // Take the M.R.P 120 lot
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  await app.press('Control+a');
  // Qty 2
  await app.press('2');
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(2);
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  await app.screenshot('TC_GRBI_051');
  // Credit party without own rate: Rate-A 100, not M.R.P 120
  await app.assertValue('#txt-salePurchaseRate-0', '100');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Amount 2 x 100 = 200.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"200.00")]');
  await app.cleanup(async () => {
    // Sale Bill Setting
    await app.click('#aControlRoomSetting');
    await app.waitText('Sale Bill Setting');
    await app.sleep(1);
    await app.clickText('Basic Setting', { insideModal: true });
    // Ask Party in Retail Billing = Don't Ask
    await app.select('#txtaskpartyinretailbilling', 'Don\'t Ask');
    await app.sleep(2);
    await app.assertValue('#txtaskpartyinretailbilling', 'Don\'t Ask');
    await app.press('Escape');
    await app.sleep(3);
    // Esc Close the empty bill
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    // Again Esc if a Select Store popup came first
    await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
    await app.sleep(1.5);
    // exit without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1);
  });
});
