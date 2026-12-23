// TC_SALE_119: Check the amount calculation on billing (Rate * Quantity / Rate * Quantity - Discount / Net Amount) and verify the functioning of each...
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-061 (Sale checklist row 61)
//   - Group: Discount and scheme
//   - Scenario: Check the amount calculation on billing (Rate * Quantity / Rate * Quantity - Discount / Net Amount) and verify the functioning of each condition
//   - Needs: any trade
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - The Amount column follows Control Room Sale > Amount Calculation on Billing: Rate * Quantity = gross (100), Rate * Quantity - Discount = after item discount (90), Net Amount = after discount plus tax (90 here, no GST); Invoice Value is the same in every mode
// Destructive: yes
// spec-hash: 2f6ad45a22b53632
import { test, expect } from '../../lib/fixtures';

test('Check the amount calculation on billing (Rate * Quantity / Rate * Quantity - Di… → in QA Garment → The Amount column follows Control Room Sale > Amount Calculation on B…', { tag: ['@TC_SALE_119', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_119', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Sale: Amount Calculation on Billing = Rate * Quantity
  await app.setSetting('Amount Calculation on Billing #1 = Rate * Quantity');
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // New bill is ready (Cash Account default party)
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  await app.waitText('Select Item');
  // Pick QA_Item_GST5 (rate 50)
  await app.click('xpath=//div[@role="gridcell" and normalize-space(.)="QA_Item_GST5"]', { insideModal: true, note: 'Pick QA_Item_GST5 (rate 50)' });
  // Quantity 2
  await app.press('2', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-free-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-discount1-0' });
  // Discount 10 %
  await app.press('0', { target: '#txt-discount1-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Amount column = 100.00 with Rate * Quantity
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"100.00")]');
  // Invoice is 90 in every mode
  await app.expectTotal('total_disc=10, invoice_value=90');
  // Back to the dashboard without saving
  await app.press('Alt+H');
  await app.waitText('Transaction data will be loss');
  // Discard the bill
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('Net Sale');
  // Sale: Amount Calculation on Billing = Rate * Quantity - Discount
  await app.setSetting('Amount Calculation on Billing #1 = Rate * Quantity - Discount');
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // New bill is ready (Cash Account default party)
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  await app.waitText('Select Item');
  // Pick QA_Item_GST5 (rate 50)
  await app.click('xpath=//div[@role="gridcell" and normalize-space(.)="QA_Item_GST5"]', { insideModal: true, note: 'Pick QA_Item_GST5 (rate 50)' });
  // Quantity 2
  await app.press('2', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-free-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-discount1-0' });
  // Discount 10 %
  await app.press('0', { target: '#txt-discount1-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Amount column = 90.00 with Rate * Quantity - Discount
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"90.00")]');
  // Invoice is 90 in every mode
  await app.expectTotal('total_disc=10, invoice_value=90');
  // Back to the dashboard without saving
  await app.press('Alt+H');
  await app.waitText('Transaction data will be loss');
  // Discard the bill
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('Net Sale');
  // Sale: Amount Calculation on Billing = Net Amount
  await app.setSetting('Amount Calculation on Billing #1 = Net Amount');
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // New bill is ready (Cash Account default party)
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  await app.waitText('Select Item');
  // Pick QA_Item_GST5 (rate 50)
  await app.click('xpath=//div[@role="gridcell" and normalize-space(.)="QA_Item_GST5"]', { insideModal: true, note: 'Pick QA_Item_GST5 (rate 50)' });
  // Quantity 2
  await app.press('2', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-free-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-discount1-0' });
  // Discount 10 %
  await app.press('0', { target: '#txt-discount1-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Amount column = 90.00 with Net Amount
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"90.00")]');
  // Invoice is 90 in every mode
  await app.expectTotal('total_disc=10, invoice_value=90');
  // Back to the dashboard without saving
  await app.press('Alt+H');
  await app.waitText('Transaction data will be loss');
  // Discard the bill
  await app.click('#btnYes', { insideModal: true });
  await app.waitText('Net Sale');
  // Put the setting back
  await app.setSetting('Amount Calculation on Billing #1 = Rate * Quantity');
  await app.screenshot('TC_SALE_119');
});
