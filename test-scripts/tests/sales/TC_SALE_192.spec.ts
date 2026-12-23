// TC_SALE_192: Item inactive
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-084 (Ajay row 84)
//   - Group: Settings toggles
//   - Manual steps: Select inactive/blocked item
//   - Needs: any trade
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
//   - Data: item QA_Item_Hidden exists with Advance Info > Other Info: Prohibited = Yes, Visibility = Hide (created by the verifier, opening stock 10)
// Expected:
//   - Item should not be selectable
// spec-hash: 8c55d15135e1f085
import { test, expect } from '../../lib/fixtures';

test('Item inactive → in QA Garment → open Sale Bill → pick QA_Item_Hid → pick QA_Item_GST1 → Item should not be selectable', { tag: ['@TC_SALE_192', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_192', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Item list (Master > Inventory Master > Item)
  await app.press('Alt+i');
  await app.waitText('Item List');
  // QA_Item_Hidden exists (Edit > Advance Info > Other Info: Prohibited = Yes, Visibility = Hide)
  await app.waitText('QA_Item_Hidden');
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  await app.waitText('Select Item');
  // Item list loaded
  await app.waitText('QA_Item_GST12');
  // Search the blocked item
  await app.fill('input#searchItems', 'QA_Item_Hid', { insideModal: true });
  await app.sleep(2);
  // Highlight QA_Item_Hidden
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_Hidden"]', { insideModal: true });
  // Try to take it
  await app.press('Enter');
  await app.sleep(3);
  // Not taken: the item list stays open
  await app.assertVisible('input#searchItems');
  await app.screenshot('TC_SALE_192');
  await app.press('Control+a', { target: 'input#searchItems' });
  // Control: a normal item
  await app.fill('input#searchItems', 'QA_Item_GST1', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // The normal item is taken and the list closes
  await app.assertNotVisible('input#searchItems');
  // Line 1 is QA_Item_GST12; QA_Item_Hidden was never added
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  await app.assertNoText('QA_Item_Hidden');
  // Leave the unsaved bill
  await app.press('Alt+h');
  // Transaction data will be loss? Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
});
