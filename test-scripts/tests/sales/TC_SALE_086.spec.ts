// TC_SALE_086: Bill discount amount
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-018 (Ajay row 18)
//   - Group: Discount and scheme
//   - Manual steps: add item-> apply bill discount amount
//   - Needs: any trade
//   - Bill Discount box is a percent field in QA Grocery (no rupee-amount option shown)
// Expected:
//   - invoice should calculate correctly (Bill Discount 10 on 360 gives Total Disc. 36.00 and Invoice Value 324.00)
// Destructive: yes
// spec-hash: 3bb9e9406d33f757
import { test, expect } from '../../lib/fixtures';

test('Bill discount amount → in QA Grocery → pick QA_Item_GST12 → pick QA_Cust086 → save → invoice should calculate correctly (Bill Discount 10 on 360 gives Tot…', { tag: ['@TC_SALE_086', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_086', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Grocery');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Click the Product cell of row 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Open the item list from Product cell (row 1)
  await app.press('Enter', { target: '#txt-itemLinkID-0', note: 'Open the item list from Product cell (row 1)' });
  await app.waitText('Select Item');
  await app.sleep(2);
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  // Item found in the list
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12")]');
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  // MRP window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  // Take the MRP line
  await app.press('Enter');
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  await app.press('3', { target: '#txt-unitToEnteredValue-0' });
  // Quantity 3
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  // Keep rate 120
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Line done: 3 x 120 = 360
  await app.press('Enter', { target: '#txt-discount2-0' });
  await app.sleep(1);
  // Customer Name (mandatory in QA Grocery)
  await app.fill('[formcontrolname="PatientName"]', 'QA_Cust086');
  // First F10 moves the cursor to Bill Discount
  await app.press('F10');
  await app.sleep(1);
  await app.press('Control+a', { target: '[formcontrolname="billDiscountInPercent"]' });
  await app.press('1', { target: '[formcontrolname="billDiscountInPercent"]' });
  await app.press('0', { target: '[formcontrolname="billDiscountInPercent"]' });
  // Bill Discount 10
  await app.press('Tab', { target: '[formcontrolname="billDiscountInPercent"]' });
  await app.sleep(1);
  await app.assertValue('[formcontrolname="billDiscountInPercent"]', '10.00');
  // Total Disc. 36.00 (10% of 360)
  await app.assertVisible('xpath=//span[contains(.,"Total Disc.") and contains(.,"36.00")]');
  // Invoice Value 324.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"324.00")]');
  await app.screenshot('TC_SALE_086');
  // Leave the unsaved bill
  await app.press('Alt+h');
  // Transaction data will be loss? Yes
  await app.click('#btnYes', { insideModal: true });
});
