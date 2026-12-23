// TC_SALE_088: Sale promotion
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-051 (Ajay row 51)
//   - Group: Discount and scheme
//   - Manual steps: create scheme->add item with scheme or bill amount as per scheme
//   - Needs: any trade
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
//   - Data: Sales Promotion QA_Scheme_GST5_10pc (Active) = Item - Free/Discount on QA_Item_Exempt, basis >= 2 PCS, (Same) Discount % 10, applicability today..31-03-2027 all days (created by the verifier)
// Expected:
//   - scheme should apply
// spec-hash: ac75a16348f40cd5
import { test, expect } from '../../lib/fixtures';

test('Sale promotion → in QA Garment → open Sale Bill → pick QA_Item_Exe → scheme should apply', { tag: ['@TC_SALE_088', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_088', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Side menu: Master
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-1-")]');
  await app.sleep(2);
  // Master > Sales Promotions
  await app.click('xpath=//a[starts-with(@id,"menu-1-6-") and @title="Sales Promotions"]');
  await app.waitText('Scheme Management');
  // The scheme exists and is Active: Item - Free/Discount, item QA_Item_Exempt, qty >= 2, (Same) Discount 10%
  await app.waitText('QA_Scheme_GST5_10pc');
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"QA_Scheme_GST5_10pc")][contains(.,"Active")]');
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  await app.waitText('Select Item');
  // Item list loaded
  await app.waitText('QA_Item_GST12');
  await app.fill('input#searchItems', 'QA_Item_Exe', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_Exempt"]', { insideModal: true });
  // Take QA_Item_Exempt (rate 100)
  await app.press('Enter');
  await app.sleep(2);
  // Qty cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  // Quantity 2 (meets the scheme)
  await app.press('2');
  await app.press('Enter');
  await app.sleep(2);
  // Load Scheme button (shows when a scheme can apply)
  await app.clickText('Load Scheme');
  await app.waitText('Applicable Scheme');
  // QA scheme listed with Discount % 10
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Scheme")][contains(.,"10.00")]');
  // Apply it (green tick)
  await app.click('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Scheme")]//div[@col-id="0"]', { insideModal: true });
  await app.sleep(3);
  // Scheme applied: Disc 1 % = 10
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1" and contains(.,"10.00")]');
  // Invoice Value 2 x 100 - 10% = 180.00 (Total Item Disc. 20.00)
  await app.assertText('180.00');
  await app.screenshot('TC_SALE_088');
  // Leave the unsaved bill
  await app.press('Alt+h');
  // Transaction data will be loss? Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
});
