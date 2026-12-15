// TC_CHEM_172: Load Pending Orders = Not required: no order is offered in the bill
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:chemist, trade:pharma, sale-order, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Load Pending Orders = Not required (2)
//   - KB: Profiler.cs:1404-1434
// Expected:
//   - Bill starts with an empty grid even when the party has pending orders
// Destructive: yes
// spec-hash: c956a455e7757cc6
import { test, expect } from '../../lib/fixtures';

test('Load Pending Orders = Not required: no order is offered in the bill → in QA Pharma Distribution → Bill starts with an empty grid even when the party has pending orders', { tag: ['@TC_CHEM_172', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_172', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Load Pending Orders = Not required'] });
  // Precondition: Load Pending Orders = Not required
  await app.ensureSetting('Load Pending Orders = Not required', { optionalEnv: true });
  // CR 286 Not Required
  await app.setSetting('Load Pending Orders = Not Required');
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
  // No Pending Orders window
  await app.assertNoText('Pending Orders of QA_Party_MH');
  // Close a pending quotation/challan window if one opens (CR 140)
  await app.clickText('Cancel', { optional: true, insideModal: true });
  // Grid starts empty
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_")]');
  await app.screenshot('TC_CHEM_172');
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
