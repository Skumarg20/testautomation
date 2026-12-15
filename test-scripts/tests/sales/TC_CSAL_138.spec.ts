// TC_CSAL_138: Search by invoice number brings that bill to the top of the list
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, list, search, passed
// Preconditions:
//   - Manual steps: Sale > Bill -> type a bill number in Search
//   - KB: careportal:303045
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - Matching bill shows at the top
// Destructive: yes
// spec-hash: 294d562a066d4ab3
import { test, expect } from '../../lib/fixtures';

test('Search by invoice number brings that bill to the top of the list → in QA Garment → open Sale Bill → pick QA_Item_GST5 → save → Matching bill shows at the top', { tag: ['@TC_CSAL_138', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_138', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_GST5"]', { insideModal: true });
  // Take QA_Item_GST5 (rate 50)
  await app.press('Enter');
  await app.sleep(2);
  // Qty cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  // Quantity 7 (7 x 50 = 350)
  await app.press('7');
  await app.press('Enter');
  await app.sleep(2);
  // Invoice Value 350.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"350.00")]');
  // Remember the bill number
  await app.readValue('[formcontrolname="entryNo"]', 'bn');
  // Save
  await app.press('F10');
  // Saved: print popup
  await app.waitText('Select Format');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  // Sale bill list
  await app.press('Alt+m');
  // Leave the new empty bill
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('GST Invoice List');
  await app.sleep(3);
  // Period drop-down
  await app.clickText('Today');
  await app.sleep(1);
  // This Month: many bills
  await app.clickText('This Month');
  await app.sleep(4);
  // Our new bill is in the list
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"{ctx.bn}")][contains(.,"350.00")]');
  // Before the search it is not the top row (newest bill is listed last)
  await app.assertNotVisible('xpath=//div[@role="row"][@row-index="0"][contains(.,"{ctx.bn}")]');
  // Type the bill number in Search
  await app.fill('placeholder=Search here..', '{ctx.bn}');
  await app.sleep(3);
  // The matching bill is now the top row
  await app.assertVisible('xpath=//div[@role="row"][@row-index="0"][contains(.,"{ctx.bn}")][contains(.,"350.00")]');
  await app.screenshot('TC_CSAL_138');
  await app.press('Alt+h');
  await app.sleep(2);
});
