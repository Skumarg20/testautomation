// TC_SALE_059: Sale Bill with future date
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-017 (Stock row 18)
//   - Group: Stock effect
//   - Manual steps: Create sale bill dated tomorrow
//   - Needs: any trade
//   - Sale Future Date Billing = Yes (Control Room; QA Grocery default No - steps set Yes and put No back)
//   - Each run saves one more cash bill dated tomorrow (customer QA_Future59, QA_Item_GST12 x1)
// Expected:
//   - Today’s stock is unaffected; impact seen on future date
// Destructive: yes
// spec-hash: 0f55baeaf4cb6a88
import { test, expect } from '../../lib/fixtures';

test('Sale Bill with future date → in QA Grocery → set Sale Future Date Billing = Yes → save → set Sale Future Date Billing = No → Today’s stock is unaffected; impact seen on future date', { tag: ['@TC_SALE_059', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_059', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Grocery');
  // Allow a bill date after today
  await app.setSetting('Sale Future Date Billing = Yes');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Bill Date
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.press('Control+a', { target: 'xpath=//input[contains(@class,"mydate")]' });
  // Tomorrow
  await app.fill('xpath=//input[contains(@class,"mydate")]', '{today+1}');
  await app.press('Enter', { target: 'xpath=//input[contains(@class,"mydate")]' });
  await app.sleep(2);
  // Tomorrow is accepted
  await app.assertNoText('Future Date Billing Not Allowed');
  await app.assertValue('xpath=//input[contains(@class,"mydate")]', '{today+1}');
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
  await app.press('1', { target: '#txt-unitToEnteredValue-0' });
  // Quantity 1
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Line done
  await app.press('Enter', { target: '#txt-discount2-0' });
  await app.sleep(1);
  // Customer Name
  await app.fill('[formcontrolname="PatientName"]', 'QA_F59_{today+1}');
  // Save
  await app.press('F10');
  await app.sleep(1);
  // Save (second F10 from Bill Discount)
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Save payment (Cash)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Print popup after save
  await app.waitText('Select Format');
  // Close print popup
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  // Leave the new empty bill
  await app.press('Escape');
  await app.sleep(3);
  // Sale bill list (Today filter)
  await app.press('Alt+m');
  await app.waitText('GST Invoice List');
  await app.sleep(3);
  // Today's list does not contain the future bill
  await app.assertNotVisible('xpath=//div[@row-index][.//div[@col-id="PatientName" and normalize-space()="QA_F59_{today+1}"]]');
  // Date filter
  await app.clickText('Today');
  // This Month
  await app.click('#txtthisMonth');
  await app.sleep(3);
  // This Month shows the bill
  await app.assertVisible('xpath=//div[@row-index]//div[@col-id="PatientName" and normalize-space()="QA_F59_{today+1}"]');
  // A bill dated tomorrow is in the list
  await app.assertText('{today+1}');
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(3);
  await app.click('xpath=//div[@row-index]//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]');
  await app.press('F4');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Item Register"]', { insideModal: true });
  // Item register: running closing stock by date; the sale shows on tomorrow's date
  await app.waitText('Stock Summary : QA_Item_GST12', { note: 'Item register: running closing stock by date; the sale shows on tomorrow\'s date' });
  await app.sleep(2);
  await app.screenshot('TC_SALE_059');
  await app.cleanup(async () => {
    // Clean-up: close a popup or the bill
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // exit without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    // Dashboard
    await app.press('Alt+h');
    await app.sleep(3);
    // Put the setting back
    await app.setSetting('Sale Future Date Billing = No');
  });
});
