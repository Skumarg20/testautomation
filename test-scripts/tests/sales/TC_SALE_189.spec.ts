// TC_SALE_189: Select item
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-006 (Ajay row 6)
//   - Group: Settings toggles
//   - Manual steps: select items by barcode
//   - Needs: any trade
//   - Settings: Barcode Required = Master wise (the steps set it; it was No before; it was put back to No by hand after the run)
//   - Data: QA_Item_GST12 master barcode 11110001 (item re-saved once after switching to Master wise)
// Expected:
//   - items should appear in the grid
// Destructive: yes
// spec-hash: 90c0490d89cf82a0
import { test, expect } from '../../lib/fixtures';

test('Select item → in QA Pharma Distribution → set Barcode Required = Master wise → open Sale Bill → items should appear in the grid', { tag: ['@TC_SALE_189', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_189', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Barcode Required = Master wise'] });
  // Precondition: Barcode Required = Master wise
  await app.ensureSetting('Barcode Required = Master wise', { optionalEnv: true });
  // Barcode kept in the item master
  await app.setSetting('Barcode Required = Master wise');
  await app.openScreen('sale_bill');
  await app.sleep(3);
  // Grid has a Barcode column
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Barcode cell of line 1 (closes the item list if it opened)
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.sleep(1);
  // Cursor in the Barcode cell
  await app.assertVisible('#txt-tmp_barcode-0:focus');
  // Scan barcode 11110001 (QA_Item_GST12 master barcode)
  await app.press('1');
  await app.press('1');
  await app.press('1');
  await app.press('1');
  await app.press('0');
  await app.press('0');
  await app.press('0');
  await app.press('1');
  await app.assertValue('#txt-tmp_barcode-0', '11110001');
  await app.press('Enter');
  // Item found: its batch window opens
  await app.waitText('Closing Qty.', { note: 'Item found: its batch window opens' });
  await app.assertText('QA_Item_GST12');
  // Batch QAB1
  await app.press('Enter', { note: 'Batch QAB1' });
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  // Quantity 2
  await app.press('2');
  await app.press('Enter');
  await app.sleep(1);
  // Item appears in the grid
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"2.00")]');
  // 2 x 100 = 200.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"200.00")]');
  await app.screenshot('TC_SALE_189');
  await app.sleep(1);
  // End the grid cell edit
  await app.press('Escape');
  await app.sleep(1.5);
  await app.sleep(1);
  // Close button of the bill
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { insideModal: true });
  await app.sleep(1.5);
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
});
