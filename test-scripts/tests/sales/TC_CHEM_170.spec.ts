// TC_CHEM_170: Load Pending Orders = Automatic: pending sale order of the party loads into the bill
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:chemist, trade:pharma, sale-order, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Sale Order = Yes; Load Pending Orders (CR 286, '0-automatic, 1-selection, 2-not required') = Automatic (crawl: both companies Automatic)
//   - Data: sale order QA_SO_1 for QA_PARTY: QA_BATCH_ITEM qty 10
//   - Manual steps: Sale > Bill -> Create -> party QA_PARTY
//   - KB: Profiler.cs:1404-1434 (CR 286 for types 3/5/13); TransactionOutComponent.getloadPendingOrders (processout.transaction.component.ts:14062)
// Expected:
//   - Pending order items are loaded into the bill without a selection window
// Destructive: yes
// spec-hash: 8d8f3bfe74b7b9a3
import { test, expect } from '../../lib/fixtures';

test('Load Pending Orders = Automatic: pending sale order of the party loads into the… → in QA Pharma Distribution → Pending order items are loaded into the bill without a selection wind…', { tag: ['@TC_CHEM_170', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_170', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Sale Order = Yes', '2-not required\') = Automatic'] });
  // Precondition: Sale Order = Yes
  await app.ensureSetting('Sale Order = Yes', { optionalEnv: true });
  // Precondition: 2-not required') = Automatic
  await app.ensureSetting('2-not required\') = Automatic', { optionalEnv: true });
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
  await app.screenshot('TC_CHEM_170_auto');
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
