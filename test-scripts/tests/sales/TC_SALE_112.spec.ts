// TC_SALE_112: Check for Volume discount(Lumpsum, percentage ,perunit) if it's calculation is correct or not, according to controlroom setting
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-020 (Sale checklist row 20)
//   - Group: Discount and scheme
//   - Needs: changes tenant settings, xdist group
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
//   - Setting: Volume Discount 1st? (Control Room / Item Setting > Discount; was No) set to perUnit, Lumpsum, Percentage in turn, back to No at the end
//   - Data: item QA_Item_VolDisc (Sale Rate 200, Vol. Disc 5 in Advance Info > Discount, opening 50) created by the verifier
// Expected:
//   - With Volume Discount 1st? = perUnit, item volume discount 5 and qty 3 at rate 200: Volume Disc. 15.00, Invoice Value 585.00
//   - Lumpsum: Volume Disc. 5.00, Invoice Value 595.00
//   - Percentage: Volume Disc. 30.00 (5% of 600), Invoice Value 570.00
// Destructive: yes
// spec-hash: 8b304f09e4ad758c
import { test, expect } from '../../lib/fixtures';

test('Check for Volume discount(Lumpsum, percentage ,perunit) if it\'s calculation is… → in QA Garment → With Volume Discount 1st? = perUnit, item volume discount 5 and qty 3…', { tag: ['@TC_SALE_112', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_112', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Control Room (Item settings): Volume Discount 1st = perUnit
  await app.setSetting('Volume Discount 1st? #1 = perUnit');
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  await app.waitText('Select Item');
  // Item list loaded
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_Vol', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_VolDisc"]', { insideModal: true });
  // Take QA_Item_VolDisc (rate 200, Vol. Disc 5)
  await app.press('Enter');
  await app.sleep(2);
  // Qty cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  // Quantity 3 (gross 600)
  await app.press('3');
  await app.press('Enter');
  await app.sleep(2);
  // Vol. Disc1 column shows the item's 5
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="volumediscount" and contains(.,"5")]');
  // Discount Info shows Volume Disc.
  await app.assertText('Volume Disc.');
  // perUnit: volume discount 15.00
  await app.assertVisible('xpath=//div[contains(.,"Volume Disc") and not(*)]/following-sibling::div[1]/span[contains(@class,"blueColor") and contains(.,"15.00")]');
  // Invoice Value 585.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"Invoice Value") and contains(normalize-space(),"585.00")]');
  await app.screenshot('TC_SALE_112_perUnit');
  // Leave the unsaved bill
  await app.press('Alt+h');
  // Transaction data will be loss? Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Control Room (Item settings): Volume Discount 1st = Lumpsum
  await app.setSetting('Volume Discount 1st? #1 = Lumpsum');
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  await app.waitText('Select Item');
  // Item list loaded
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_Vol', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_VolDisc"]', { insideModal: true });
  // Take QA_Item_VolDisc (rate 200, Vol. Disc 5)
  await app.press('Enter');
  await app.sleep(2);
  // Qty cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  // Quantity 3 (gross 600)
  await app.press('3');
  await app.press('Enter');
  await app.sleep(2);
  // Vol. Disc1 column shows the item's 5
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="volumediscount" and contains(.,"5")]');
  // Discount Info shows Volume Disc.
  await app.assertText('Volume Disc.');
  // Lumpsum: volume discount 5.00
  await app.assertVisible('xpath=//div[contains(.,"Volume Disc") and not(*)]/following-sibling::div[1]/span[contains(@class,"blueColor") and contains(.,"5.00")]');
  // Invoice Value 595.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"Invoice Value") and contains(normalize-space(),"595.00")]');
  await app.screenshot('TC_SALE_112_Lumpsum');
  // Leave the unsaved bill
  await app.press('Alt+h');
  // Transaction data will be loss? Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Control Room (Item settings): Volume Discount 1st = Percentage
  await app.setSetting('Volume Discount 1st? #1 = Percentage');
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  await app.waitText('Select Item');
  // Item list loaded
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_Vol', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_VolDisc"]', { insideModal: true });
  // Take QA_Item_VolDisc (rate 200, Vol. Disc 5)
  await app.press('Enter');
  await app.sleep(2);
  // Qty cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  // Quantity 3 (gross 600)
  await app.press('3');
  await app.press('Enter');
  await app.sleep(2);
  // Vol. Disc1 column shows the item's 5
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="volumediscount" and contains(.,"5")]');
  // Discount Info shows Volume Disc.
  await app.assertText('Volume Disc.');
  // Percentage: volume discount 30.00
  await app.assertVisible('xpath=//div[contains(.,"Volume Disc") and not(*)]/following-sibling::div[1]/span[contains(@class,"blueColor") and contains(.,"30.00")]');
  // Invoice Value 570.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"Invoice Value") and contains(normalize-space(),"570.00")]');
  await app.screenshot('TC_SALE_112_Percentage');
  // Leave the unsaved bill
  await app.press('Alt+h');
  // Transaction data will be loss? Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Put the setting back (was No)
  await app.setSetting('Volume Discount 1st? #1 = No');
});
