// TC_GRBI_396: No Schedule H / narcotic confirmation while billing in grocery or billing company
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, settings, negative, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Narco/Sch-H Item Billing Required? (id 102) at trade default (T only for business types 5 and 13)
//   - Data: an item whose tax/category would be Schedule H in a chemist company
//   - Manual steps: Sale > Bill -> Create -> add the item
//   - KB: registry setting 102 byBusinessType {5: T, 13: T}; glossary-module-map.md (CR 102 default T for 5 and 13)
// Expected:
//   - No Schedule H / narcotic confirmation popup and no patient/doctor prompt for the item
// Destructive: yes
// spec-hash: 0e56e10db7ce0e3b
import { test, expect } from '../../lib/fixtures';

test('No Schedule H / narcotic confirmation while billing in grocery or billing compa… → in QA Grocery → No Schedule H / narcotic confirmation popup and no patient/doctor pro…', { tag: ['@TC_GRBI_396', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_396', createsData: false });
  await app.useCompany('QA Grocery');
  // Trade default No
  await app.ensureSetting('Narco/Sch-H Item Billing Required? = No');
  await app.openScreen('sale_bill');
  await app.waitText('Bill No.');
  await app.sleep(2);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party list loaded
  await app.waitText('QA_Party_Debtor');
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(4);
  // First Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Typing opens Select Item
  await app.fill('#txt-itemLinkID-0', 'QA', { note: 'Typing opens Select Item' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2.5);
  // Take the item
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(2);
  // No Schedule H confirmation
  await app.assertNoText('Schedule H');
  // No narcotic confirmation
  await app.assertNoText('Narcotic');
  // No doctor/patient details demanded
  await app.assertNoText('Doctor');
  // Line accepted, cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.screenshot('TC_GRBI_396');
  await app.cleanup(async () => {
    // Leave the bill
    await app.press('Alt+H');
    // Transaction data will be loss? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Dashboard, nothing saved
    await app.waitText('Net Sale');
  });
  await app.useCompany('QA Billing General');
  // Trade default No
  await app.assertSetting('Narco/Sch-H Item Billing Required? = No');
  await app.openScreen('sale_bill');
  await app.waitText('Bill No.');
  await app.sleep(2);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party list loaded
  await app.waitText('QA_Party_Debtor');
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(4);
  // First Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Typing opens Select Item
  await app.fill('#txt-itemLinkID-0', 'QA', { note: 'Typing opens Select Item' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2.5);
  // Take the item
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(2);
  // No Schedule H confirmation
  await app.assertNoText('Schedule H');
  // No narcotic confirmation
  await app.assertNoText('Narcotic');
  // No doctor/patient details demanded
  await app.assertNoText('Doctor');
  // Line accepted, cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.screenshot('TC_GRBI_396');
  await app.cleanup(async () => {
    // Leave the bill
    await app.press('Alt+H');
    // Transaction data will be loss? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Dashboard, nothing saved
    await app.waitText('Net Sale');
  });
});
