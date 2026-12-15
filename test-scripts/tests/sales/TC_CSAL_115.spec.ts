// TC_CSAL_115: Merge customer with the same from and to id shows a warning
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, counter-sale, negative, passed
// Preconditions:
//   - Manual steps: Counter Sale -> Merge -> from 1 to 1
//   - KB: pos-counter-sale.md 7.2 (MergeCustomer: same id -> warning); pos-counter-sale.md 7.2 re-checked
//   - Open question: re-checked KB - MergeCustomerComponent docs quote only 'Customer Id <id> not found!'; the warning text for the same from/to id is not quoted.
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
//   - Counter Sale screen reachable with Alt+A in QA Garment
// Expected:
//   - Warning shown, nothing merged; from 1 to 2 merges entries
// Destructive: yes
// spec-hash: 356e001b49976ebd
import { test, expect } from '../../lib/fixtures';

test('Merge customer with the same from and to id shows a warning → in QA Garment → pick QA_Item_GST5 → pick QA_Item_GST12 → save → Warning shown, nothing merged; from 1 to 2 merges entries', { tag: ['@TC_CSAL_115', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_115', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Counter Sale (Alt+A); it opens although Control Room shows Counter Sale = No
  await app.press('Alt+A');
  await app.waitText('Counter Sale [Multi Customers]');
  await app.sleep(3);
  // Cust 1 is offered on the first line
  await app.assertValue('#txt-Customer-0', '1');
  // Customer 1
  await app.press('Enter', { target: '#txt-Customer-0' });
  await app.sleep(1);
  // Enter on Barcode opens the item list
  await app.press('Enter', { note: 'Enter on Barcode opens the item list' });
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_GST5"]', { insideModal: true });
  // Take QA_Item_GST5 (qty 1 at 50)
  await app.press('Enter');
  await app.sleep(3);
  // Line saved in real time for customer 1: QA_Item_GST5, amount 50.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]]//div[@col-id="Amount" and contains(.,"50.00")]');
  // Next line: change Cust to 2
  await app.press('Backspace', { target: '#txt-Customer-1' });
  await app.press('2', { target: '#txt-Customer-1' });
  await app.press('Enter', { target: '#txt-Customer-1' });
  await app.sleep(1);
  await app.press('Enter');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Customer 2 has QA_Item_GST12 (100.00)
  await app.assertVisible('xpath=//div[@row-index="1"][.//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]]//div[@col-id="Customer" and contains(.,"2")]');
  // Leave the empty next line (app asks to exit without saving)
  await app.press('Escape');
  // No: stay in Counter Sale
  await app.clickText('No', { insideModal: true });
  // Merge
  await app.press('F8');
  await app.waitText('Merge Customer Number');
  // Enter CustomerId 1
  await app.fill('#fromCustId', '1', { insideModal: true });
  // Replace with CustId 1 (same id)
  await app.fill('#toCustId', '1', { insideModal: true });
  // Save
  await app.click('#btn-Save', { insideModal: true });
  // Warning shown
  await app.waitText('New Customerid And Replacing Customerid Is Same');
  await app.screenshot('TC_CSAL_115_same');
  // Merge window stays open; nothing merged
  await app.assertVisible('#toCustId');
  // Line 1 still customer 1
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]]//div[@col-id="Customer" and contains(.,"1")]');
  // Replace with CustId 2
  await app.fill('#toCustId', '2', { insideModal: true });
  // Save
  await app.click('#btn-Save', { insideModal: true });
  await app.sleep(3);
  // Merge window closes
  await app.assertNotVisible('#toCustId');
  // Customer 1's line now belongs to customer 2
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]]//div[@col-id="Customer" and contains(.,"2")]');
  await app.assertVisible('xpath=//div[@row-index="1"][.//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]]//div[@col-id="Customer" and contains(.,"2")]');
  await app.screenshot('TC_CSAL_115_merged');
  // Clean up: leave the empty line
  await app.press('Escape');
  await app.clickText('No', { insideModal: true });
  // Convert To Bill (clean-up)
  await app.press('F10');
  await app.waitText('Bill Conversion');
  // Customer 2
  await app.fill('#fromCustId', '2', { insideModal: true });
  await app.click('#btn-Save', { insideModal: true });
  await app.waitText('Sale Bill 1');
  await app.sleep(4);
  // Both merged lines load into one bill (150.00)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"150.00")]');
  // Save the bill
  await app.press('F10');
  await app.waitText('Select Format');
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
});
