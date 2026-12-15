// TC_SALE_241: Date validation
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-150 (Ajay row 150)
//   - Group: General
//   - Manual steps: Enter invalid/future/backdated date
//   - Needs: any trade
//   - Settings: Control Room > Sale BackDate Billing = No, Sale Future Date Billing = No (steps assert them)
// Expected:
//   - Date should be validated according to configuration
// spec-hash: 77aad6b4640aa932
import { test, expect } from '../../lib/fixtures';

test('Date validation → in QA Automobile → set Sale BackDate Billing = No → set Sale Future Date Billing = No → open Sale Bill → pick QA_Item_GST5 → Date should be validated according to configuration', { tag: ['@TC_SALE_241', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_241', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Automobile', { preconds: ['Sale BackDate Billing = No', 'Sale Future Date Billing = No'] });
  // Precondition: Sale BackDate Billing = No
  await app.ensureSetting('Sale BackDate Billing = No', { optionalEnv: true });
  // Precondition: Sale Future Date Billing = No
  await app.ensureSetting('Sale Future Date Billing = No', { optionalEnv: true });
  // Control Room: Sale BackDate Billing = No
  await app.ensureSetting('Sale BackDate Billing = No');
  // Control Room: Sale Future Date Billing = No
  await app.ensureSetting('Sale Future Date Billing = No');
  await app.openScreen('sale_bill');
  // Party window opens on a new bill
  await app.waitText('Select Party');
  await app.sleep(2);
  // Take the first party (Cash Account)
  await app.press('Enter');
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Open the item list on line 1
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1);
  // Search QA_Item_GST5
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(3);
  // Pick it from the item list
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick it from the item list' });
  await app.sleep(4);
  // Line 1 is QA_Item_GST5
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST5")]');
  // Qty 2
  await app.fill('#txt-quantity-0', '2', { insideModal: true });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(2);
  // Rate (default)
  await app.press('Enter');
  await app.sleep(2);
  // Disc 0
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"100.00")]');
  await app.click('xpath=//input[contains(@class,"mydate")]', { insideModal: true });
  await app.sleep(1);
  // Yesterday's date
  await app.fill('xpath=//input[contains(@class,"mydate")]', '{today-1}', { insideModal: true });
  await app.press('Enter', { target: 'xpath=//input[contains(@class,"mydate")]' });
  // Back date refused
  await app.waitText('Back Date Billing Not Allowed');
  await app.screenshot('TC_SALE_241_8808_back');
  await app.sleep(4);
  await app.click('xpath=//input[contains(@class,"mydate")]', { insideModal: true });
  await app.sleep(1);
  // Tomorrow's date
  await app.fill('xpath=//input[contains(@class,"mydate")]', '{today+1}', { insideModal: true });
  await app.press('Enter', { target: 'xpath=//input[contains(@class,"mydate")]' });
  // Future date refused
  await app.waitText('Future Date Billing Not Allowed');
  await app.screenshot('TC_SALE_241_8808_future');
  await app.sleep(4);
  await app.click('xpath=//input[contains(@class,"mydate")]', { insideModal: true });
  await app.sleep(1);
  // Today's date
  await app.fill('xpath=//input[contains(@class,"mydate")]', '{today}', { insideModal: true });
  await app.press('Enter', { target: 'xpath=//input[contains(@class,"mydate")]' });
  await app.sleep(2);
  // Today is accepted
  await app.assertNoText('Date Billing Not Allowed');
  // Close the bill (Esc Close button)
  await app.click('xpath=//button[contains(.,"Close") and contains(.,"Esc")]');
  await app.sleep(2);
  // Exit without saving
  await app.click('#btnYes', { insideModal: true });
  // The bill is cleared to a new empty bill
  await app.waitText('Select Party');
  await app.sleep(2);
  // Close the party window
  await app.press('Escape');
  await app.sleep(2);
  // Close the empty bill
  await app.press('Escape');
  await app.waitText('Net Sale');
});
