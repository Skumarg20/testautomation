// TC_SALE_065: Cancel challan before bill conversion
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-023 (Stock row 24)
//   - Group: Stock effect
//   - Manual steps: Cancel challan before it's billed
//   - Needs: any trade
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
//   - Setting: Sale Challan = Yes (Control Room; was No, set back to No at the end)
//   - Stock check uses QA_Item_GST5 stock 77 in the Item List (self-restoring)
//   - Rewritten 2026-11-23: fixed stock figures replaced by read value + the expected change (other tests keep selling/buying the same QA items).
// Expected:
//   - Stock restored fully
// Destructive: yes
// spec-hash: 9599d73cdf109559
import { test, expect } from '../../lib/fixtures';

test('Cancel challan before bill conversion → in QA Garment → set Sale Challan = Yes → pick QA_Item_GST5 → save → set Sale Challan = No → Stock restored fully', { tag: ['@TC_SALE_065', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_065', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask', 'Sale Challan = Yes'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Precondition: Sale Challan = Yes
  await app.ensureSetting('Sale Challan = Yes', { optionalEnv: true });
  // Shows Sale > Challan and Alt+C (was No)
  await app.setSetting('Sale Challan = Yes');
  // Item list
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.waitText('QA_Item_GST5');
  // Read the stock now (was: Stock before: QA_Item_GST5 = 77; the figure drifts as other tests run)
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST5"]]//div[@col-id="Opening"]', 'stock_0_0', { note: 'Read the stock now (was: Stock before: QA_Item_GST5 = 77; the figure drifts as other tests run)' });
  // New sale challan
  await app.press('Alt+C');
  await app.waitText('Challan No.');
  await app.sleep(3);
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  await app.waitText('Select Item');
  // Item list loaded
  await app.waitText('QA_Item_GST12');
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_GST5"]', { insideModal: true });
  // Take QA_Item_GST5
  await app.press('Enter');
  await app.sleep(2);
  // Qty cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  // Quantity 3
  await app.press('3');
  await app.press('Enter');
  await app.sleep(1);
  // 3 x 50 = 150
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"150.00")]');
  // Save the challan
  await app.press('F10');
  // Saved: print popup
  await app.waitText('Select Format');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  // Close the next empty challan
  await app.press('Escape');
  // Exit this voucher without saving? Yes
  await app.clickText('Yes', { insideModal: true });
  await app.sleep(2);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.waitText('QA_Item_GST5');
  // Read the stock again (The challan took 3: stock 74)
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST5"]]//div[@col-id="Opening"]', 'stock_0_1', { note: 'Read the stock again (The challan took 3: stock 74)' });
  // Stock moved by -3 as the case expects (was: The challan took 3: stock 74)
  await app.assertSame('{ctx.stock_0_0} - 3', '{ctx.stock_0_1}', { note: 'Stock moved by -3 as the case expects (was: The challan took 3: stock 74)' });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(4);
  // Side menu: Purchase (folds Sale)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Sale > Challan (list)
  await app.click('xpath=//a[starts-with(@id,"menu-2-1-") and @title="Challan"]');
  await app.waitText('Sale Challan List');
  // The new challan (not billed) is listed
  await app.waitText('150.00');
  // Row menu (Delete / Logs / Convert To Bill): there is no separate Cancel
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="entryNo" and starts-with(normalize-space(),"CH")]][contains(.,"150.00")])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
  await app.sleep(2);
  // Delete = cancel the challan before it is billed
  await app.click('xpath=//*[normalize-space()="Delete" and not(*[normalize-space()="Delete"])]', { insideModal: true });
  await app.waitText('Do you want to delete this');
  await app.clickText('Yes', { insideModal: true });
  await app.sleep(4);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.waitText('QA_Item_GST5');
  // Read the stock again (Stock fully restored: 77)
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST5"]]//div[@col-id="Opening"]', 'stock_0_2', { note: 'Read the stock again (Stock fully restored: 77)' });
  // Stock moved by +0 as the case expects (was: Stock fully restored: 77)
  await app.assertSame('{ctx.stock_0_0} + 0', '{ctx.stock_0_2}', { note: 'Stock moved by +0 as the case expects (was: Stock fully restored: 77)' });
  await app.screenshot('TC_SALE_065');
  await app.press('Alt+H');
  await app.sleep(4);
  // Put the setting back
  await app.setSetting('Sale Challan = No');
});
