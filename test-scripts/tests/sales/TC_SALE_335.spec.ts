// TC_SALE_335: Save the bill (F10) then open it in the list /sale/salebook/bill
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, positive, trade:garment, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/sales-invoice.md SI-05 (UNVERIFIED (never saved by me); PRD W1-04, PORTING-NOTES.md)
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - The saved bill appears in Sale Bill List with the party and an amount equal to the Invoice Value; after save the Print popup offers Preview
// Destructive: yes
// spec-hash: f12c5dde006cfe12
import { test, expect } from '../../lib/fixtures';

test('Save the bill (F10) then open it in the list /sale/salebook/bill → in QA Garment → open Sale Bill → pick QA_Item_GST12 → save → The saved bill appears in Sale Bill List with the party and an amount…', { tag: ['@TC_SALE_335', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_335', verifiedOn: '2026-11-18', createsData: true });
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
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_GST12"]', { insideModal: true });
  // Take QA_Item_GST12 (rate 100)
  await app.press('Enter');
  await app.sleep(2);
  // Qty cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  // Quantity 7 (7 x 100 = 700, an amount no other bill has)
  await app.press('7');
  await app.press('Enter');
  await app.sleep(2);
  // Invoice Value 700.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"700.00")]');
  // Save (F10)
  await app.press('F10');
  // Saved: print popup (Preview / Close / Print / Whatsapp)
  await app.waitText('Select Format');
  // Print preview is offered
  await app.assertVisible('xpath=//ngb-modal-window//button[contains(.,"Preview")]');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  // Sale bill list (/sale/salebook)
  await app.press('Alt+m');
  // Leave the new empty bill (Transaction data will be loss? Yes)
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('Sale Bill List');
  await app.sleep(3);
  // The bill is listed: Cash Account, amount 700.00 = invoice value
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"Cash Account")][contains(.,"700.00")]');
  await app.screenshot('TC_SALE_335');
  // Clean-up: row menu
  await app.click('xpath=(//div[@role="row"][contains(.,"Cash Account")][contains(.,"700.00")])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
  await app.sleep(2);
  // Delete the test bill
  await app.click('xpath=(//div[@role="row"][contains(.,"Cash Account")][contains(.,"700.00")])[1]//a[normalize-space()="Delete"]', { insideModal: true });
  await app.waitText('Do you want to delete this');
  await app.clickText('Yes', { insideModal: true });
  await app.sleep(4);
  await app.press('Alt+h');
  await app.sleep(3);
});
