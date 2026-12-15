// TC_CSAL_090: Load Pending Orders = Automatic loads the party's pending order when the party is selected in a bill
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, sale-order, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Sale Bill > Settings > Load Pending Orders = Automatic (crawl value), then Selection
//   - Data: QA_Party1 with one pending order
//   - KB: registry 286 Load Pending Orders; sales-purchase/01 F2 (CR 286); careportal:296821#0, careportal:302552#0
//   - Answered from KB: careportal:296821 - 'Automatic: ... software will load the challan/orders into sale bill automatically without asking it'; with 'Selection' the user selects them; careportal:302552 shows the 'Pending Sale Order' window followed by the 'Pending Order Item' window.
// Expected:
//   - Automatic: after selecting the party the pending order items are loaded into the bill without asking
//   - Selection: a 'Pending Sale Order' window lists the orders, then a 'Pending Order Item' window lets the user pick the items to load
// Destructive: yes
// spec-hash: 67820b44640855f1
import { test, expect } from '../../lib/fixtures';

test('Load Pending Orders = Automatic loads the party\'s pending order when the party… → in QA Pharma Distribution → Automatic: after selecting the party the pending order items are load…', { tag: ['@TC_CSAL_090', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_090', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Load Pending Orders = Automatic'] });
  // Precondition: Load Pending Orders = Automatic
  await app.ensureSetting('Load Pending Orders = Automatic', { optionalEnv: true });
  // CR 286 Automatic
  await app.setSetting('Load Pending Orders = Automatic');
  await app.openScreen('sale_bill');
  await app.waitText('Bill No.');
  await app.sleep(2);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party list loaded
  await app.waitText('QA_Party_MH');
  // Pick QA_Party_MH
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_MH"]', { insideModal: true, note: 'Pick QA_Party_MH' });
  await app.press('Enter');
  await app.sleep(4);
  // Automatic: no order picker
  await app.assertNoText('Pending Orders of QA_Party_MH');
  // Pending order items loaded into the grid
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_")]');
  await app.screenshot('TC_CSAL_090_auto');
  await app.cleanup(async () => {
    // Leave the bill
    await app.press('Alt+H');
    // Transaction data will be loss? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Dashboard, nothing saved
    await app.waitText('Net Sale');
  });
  // CR 286 Selection
  await app.setSetting('Load Pending Orders = Selection');
  await app.openScreen('sale_bill');
  await app.waitText('Bill No.');
  await app.sleep(2);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party list loaded
  await app.waitText('QA_Party_MH');
  // Pick QA_Party_MH
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_MH"]', { insideModal: true, note: 'Pick QA_Party_MH' });
  await app.press('Enter');
  await app.sleep(4);
  // Selection: order picker opens
  await app.waitText('Pending Orders of QA_Party_MH');
  // Pending order OS000001 listed
  await app.assertVisible('xpath=//ngb-modal-window//span[normalize-space()="OS000001"]');
  await app.click('xpath=//ngb-modal-window//span[normalize-space()="OS000001"]', { insideModal: true });
  // Tick the order
  await app.press('Space');
  // Take it
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  // Item window of the order
  await app.waitText('Pending Order Item');
  await app.sleep(1);
  // Load the items
  await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save")])[last()]', { insideModal: true });
  await app.sleep(3);
  await app.sleep(1);
  // Only the chosen order's items are in the grid
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_")]');
  await app.screenshot('TC_CSAL_090_sel');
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
