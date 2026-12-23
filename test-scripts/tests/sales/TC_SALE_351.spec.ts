// TC_SALE_351: Refresh the browser mid-bill
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:garment, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/sales-invoice.md SI-21 (question)
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - After a browser refresh mid-bill the open bill closes and is not saved as a bill.
//   - On the next new Sale Bill (Sale > Bill > +) the app shows Select Unsaved Bills listing the bill (party, bill date, amount, no. of items).
//   - Ticking the bill and pressing Save (F10) reloads it into the billing screen with its items and amount.
// Destructive: yes
// spec-hash: e931a957ef901aaf
import { test, expect } from '../../lib/fixtures';

test('Refresh the browser mid-bill → in QA Garment → open Sale Bill → pick QA_Item_GST12 → save → After a browser refresh mid-bill the open bill closes and is not save…', { tag: ['@TC_SALE_351', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_351', verifiedOn: '2026-11-18', createsData: true });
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
  // Quantity 7 (7 x 100 = 700)
  await app.press('7');
  await app.press('Enter');
  await app.sleep(1);
  // Move on through the line (the app keeps a temporary copy of the bill on the server)
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(3);
  // Invoice Value 700.00, bill not saved
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"700.00")]');
  // Refresh the browser in the middle of the bill
  await app.reload();
  await app.sleep(8);
  // The open bill is gone after the refresh
  await app.assertNotVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"700.00")]');
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  // The app offers the unsaved bills
  await app.waitText('Select Unsaved Bills');
  // Our bill: Cash Account, amount 700
  await app.assertVisible('xpath=//*[@id="UnsaveBill"]//div[@role="row"][contains(.,"Cash Account")][contains(.,"700")]');
  await app.screenshot('TC_SALE_351_unsaved');
  // Tick our bill
  await app.click('xpath=(//*[@id="UnsaveBill"]//div[@role="row"][contains(.,"Cash Account")][contains(.,"700")])[1]//div[@col-id="serialNumber"]//span[contains(@class,"ag-icon-checkbox-unchecked")]', { insideModal: true });
  await app.sleep(1);
  // Save (F10): load the ticked bill
  await app.click('xpath=//ngb-modal-window//button[contains(.,"Save")]', { insideModal: true });
  await app.sleep(5);
  // Restored line QA_Item_GST12
  await app.assertVisible('xpath=//div[@row-index="0"][contains(.,"QA_Item_GST12")]');
  // Restored Invoice Value 700.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"700.00")]');
  await app.screenshot('TC_SALE_351');
  // Clean-up: Esc Close the restored bill without saving
  await app.clickText('Close');
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
});
