// TC_SALE_103: Last deal no history
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-138 (Ajay row 138)
//   - Group: Discount and scheme
//   - Manual steps: Select item with no previous deal
//   - Needs: any trade
//   - Setting: Batch or Item wise Last Deal in Sale = ItemWise; Show Last Deal enabled (Last Deal button in the bill footer)
//   - Data: QA_Party_Debtor, QA_Item_GST12 never sold
// Expected:
//   - Item with no earlier sale: no last-deal panel or error, rate from the item master, line can be billed normally
// spec-hash: 9b063357c2a6ec07
import { test, expect } from '../../lib/fixtures';

test('Last deal no history → in QA Billing General → open Sale Bill → pick QA_Party → pick QA_Party_Debtor → pick QA_Item_GST12 → Item with no earlier sale: no last-deal panel or error, rate from the…', { tag: ['@TC_SALE_103', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_103', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Batch or Item wise Last Deal in Sale = ItemWise'] });
  // Precondition: Batch or Item wise Last Deal in Sale = ItemWise
  await app.ensureSetting('Batch or Item wise Last Deal in Sale = ItemWise', { optionalEnv: true, note: 'Precondition: Batch or Item wise Last Deal in Sale = ItemWise' });
  // New sale bill
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Party name opens Select Party
  await app.fill('[formcontrolname="ledgerName"]', 'QA_Party', { note: 'Party name opens Select Party' });
  await app.waitText('Select Party');
  await app.clickText('QA_Party_Debtor', { insideModal: true });
  // Party QA_Party_Debtor; Select Item opens
  await app.press('Enter', { note: 'Party QA_Party_Debtor; Select Item opens' });
  await app.waitText('Total no of items');
  // Let the item list load
  await app.sleep(2);
  // QA_Item_GST12 has never been sold
  await app.clickText('QA_Item_GST12', { insideModal: true });
  await app.press('Enter');
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(2);
  // No last deal panel, no error
  await app.assertNotVisible('xpath=//th[normalize-space()="S.Rate"]');
  // Rate comes from the item master (100.00)
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate" and contains(.,"100.00")]');
  await app.press('1', { target: '#txt-quantity-0' });
  await app.press('Enter');
  // Line works normally
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"100.00")]');
  await app.screenshot('TC_SALE_103');
});
