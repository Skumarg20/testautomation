// TC_CSAL_034: Ask Sale Rate Bill Wise - rate chosen at bill start applies to every item
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, rate, passed
// Preconditions:
//   - Settings: Control Room > Billing Rate > Configure > Bill Wise (Rate will be asked per bill) = Yes (CR 4453)
//   - Data: two items with different Rate A and Rate B
//   - Manual steps: Sale > Bill > Create -> choose Rate B when asked -> add both items
//   - KB: careportal:309214; registry 4453
//   - Settings: set by the steps ((Rate will be asked per bill) = Yes, was No) and put back to No by always steps
//   - Data: QA_Item_GST12 (MRP 120, Sale 100), QA_Item_GST5 (MRP 60), QA_Party_Debtor; the bill is not saved
// Expected:
//   - A Billing Rate window (cost, costPerPcs, M.R.P, Purch.Rate, Sale Rate) is asked once at the start of the bill
//   - Every item of the bill takes the chosen rate type (M.R.P: QA_Item_GST12 120, QA_Item_GST5 60)
// Destructive: yes
// spec-hash: 1fb9c5ce5986d544
import { test, expect } from '../../lib/fixtures';

test('Ask Sale Rate Bill Wise - rate chosen at bill start applies to every item → in QA Computer Hardware → A Billing Rate window (cost, costPerPcs, M.R.P, Purch.Rate, Sale Rate…', { tag: ['@TC_CSAL_034', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_034', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Computer Hardware', { preconds: ['Bill Wise = Yes'] });
  // Precondition: Bill Wise = Yes
  await app.ensureSetting('Bill Wise = Yes', { optionalEnv: true });
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Item-wise ask rate stays off
  await app.assertSetting('(Rate will be asked per item) = No');
  // Control Room > Billing Rate > Configure > Bill Wise = Yes (was No; put back at the end)
  await app.setSetting('(Rate will be asked per bill) = Yes');
  await app.press('Alt+H');
  await app.sleep(3);
  // New Sale Bill
  await app.press('Alt+n');
  await app.sleep(5);
  await app.waitText('Select Party');
  await app.sleep(1);
  // Party QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // At the start of the bill a Confirmation 'Billing Rate' window asks for the rate
  await app.waitText('Billing Rate:');
  // Rates offered
  await app.assertOptions('#branchSelect', 'cost | costPerPcs | M.R.P | Purch.Rate | Sale Rate');
  await app.screenshot('TC_CSAL_034_ask');
  // Choose M.R.P for the whole bill
  await app.select('#branchSelect', 'M.R.P', { note: 'Choose M.R.P for the whole bill' });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Save"]', { insideModal: true });
  await app.sleep(3);
  // Window closed
  await app.assertNotVisible('#branchSelect');
  // Product cell of line 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Space opens the item list
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Space opens the item list' });
  await app.waitText('Total no of items');
  // No rate question for this item (asked once per bill)
  await app.assertNotVisible('#branchSelect');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // QA_Item_GST12 takes its M.R.P 120 (Sale Rate is 100)
  await app.assertValue('#txt-salePurchaseRate-0', '120');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Product cell of line 2
  await app.click('xpath=(//div[@row-index="1"]//div[@col-id="itemLinkID"])[1]');
  // Space opens the item list
  await app.press('Space', { target: '#txt-itemLinkID-1', note: 'Space opens the item list' });
  await app.waitText('Total no of items');
  // No rate question for this item (asked once per bill)
  await app.assertNotVisible('#branchSelect');
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.waitText('QA_Item_GST5');
  await app.sleep(2);
  // Pick QA_Item_GST5
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST5' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-1' });
  // Qty 1
  await app.fill('#txt-quantity-1', '1', { insideModal: true });
  await app.assertValue('#txt-quantity-1', '1');
  await app.press('Enter', { target: '#txt-quantity-1' });
  await app.sleep(1.5);
  // QA_Item_GST5 also takes its M.R.P 60 without a second question
  await app.assertValue('#txt-salePurchaseRate-1', '60');
  await app.press('Enter', { target: '#txt-salePurchaseRate-1' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  await app.screenshot('TC_CSAL_034');
  await app.cleanup(async () => {
    // Esc: leave the bill (or close a popup/panel)
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of a new empty bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('role=button:Esc Close', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Second bill tab, if any
    await app.click('role=button:Esc Close', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    // On the dashboard
    await app.waitText('Net Sale');
    // Put it back (as found)
    await app.setSetting('(Rate will be asked per bill) = No');
    await app.assertSetting('(Rate will be asked per bill) = No');
  });
});
