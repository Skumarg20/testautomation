// TC_SALE_111: amount cal in bill-rate*qty-discount
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-218 (Ajay row 218)
//   - Group: Discount and scheme
//   - Manual steps: set amount calculation as rate*qty-discounts->add item->apply discounts
//   - Needs: any trade
//   - Disc 1.% and Disc 2.% columns switched on in the sale grid column chooser (three-dot menu)
//   - Steps pick the item by its place in the item list (ArrowDown), see TC_SALE_083
// Expected:
//   - amount should show with discounts
// Destructive: yes
// spec-hash: 619692203a983335
import { test, expect } from '../../lib/fixtures';

test('amount cal in bill-rate*qty-discount → in QA Grocery → set Amount Calculation on Billing #1 = Rate * Qu… → pick QA_Item_GST12 → amount should show with discounts', { tag: ['@TC_SALE_111', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_111', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Grocery');
  // Precondition: amount = rate x qty - discounts
  await app.setSetting('Amount Calculation on Billing #1 = Rate * Quantity - Discount');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Click the Product cell of row 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Open the item list from Product cell (row 1)
  await app.press('Enter', { target: '#txt-itemLinkID-0', note: 'Open the item list from Product cell (row 1)' });
  await app.waitText('Select Item');
  // Item list loaded
  await app.waitText('Sample Item');
  await app.sleep(2);
  // Search QA_Item_GST12 (new QA_ items now come first in the list)
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  // Item found in the list
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12")]');
  // QA_Item_GST12 (2nd in list)
  await app.press('Enter', { target: 'input#searchItems' });
  // MRP window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  // Take the MRP line
  await app.press('Enter');
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  await app.press('2', { target: '#txt-unitToEnteredValue-0' });
  // Quantity 2
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  // Keep rate 120
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Control+a', { target: '#txt-discount1-0' });
  await app.press('1', { target: '#txt-discount1-0' });
  await app.press('0', { target: '#txt-discount1-0' });
  // Disc 1 = 10%
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.press('Control+a', { target: '#txt-discount2-0' });
  await app.press('5', { target: '#txt-discount2-0' });
  // Disc 2 = 5%
  await app.press('Enter', { target: '#txt-discount2-0' });
  await app.sleep(1);
  // Line is QA_Item_GST12
  await app.assertVisible('xpath=(//div[@row-index="0"]/div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")])[1]');
  // Amount column = 240 - 10% - 5% = 205.20
  await app.assertVisible('xpath=(//div[@row-index="0"]/div[@col-id="DisplayAmount" and contains(.,"205.20")])[1]');
  // Invoice value 205.20
  await app.assertText('205.20');
  await app.screenshot('TC_SALE_111');
});
