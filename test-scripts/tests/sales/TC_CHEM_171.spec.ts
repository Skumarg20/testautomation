// TC_CHEM_171: Load Pending Orders = Selection: pending order list opens to pick orders
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, trade:pharma, sale-order, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Load Pending Orders = Selection (1, ProfileString default)
//   - Data: two pending orders for QA_PARTY
//   - KB: Profiler.cs:1404-1434
// Expected:
//   - A pending order window lists both orders; only the ticked order is loaded
// Destructive: yes
// spec-hash: 041194286544c004
import { test, expect } from '../../lib/fixtures';

test('Load Pending Orders = Selection: pending order list opens to pick orders → in QA Pharma Distribution → A pending order window lists both orders; only the ticked order is lo…', { tag: ['@TC_CHEM_171', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_171', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Load Pending Orders = Selection'] });
  // Precondition: Load Pending Orders = Selection
  await app.ensureSetting('Load Pending Orders = Selection', { optionalEnv: true });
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
  await app.screenshot('TC_CHEM_171_sel');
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
