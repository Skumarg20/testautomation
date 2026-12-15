// TC_SALE_033: Backdated billing
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-151 (Ajay row 151)
//   - Group: Stock effect
//   - Manual steps: Enable backdated billing → create bill
//   - Needs: changes tenant settings, xdist group
//   - Sale BackDate Billing = Yes (Control Room; set by the steps; was No and was put back to No after the run)
//   - Steps pick the item by its place in the item list (ArrowDown)
// Expected:
//   - Bill should save and stock/ledger should update correctly
// Destructive: yes
// spec-hash: 1a0e8befcdc216c0
import { test, expect } from '../../lib/fixtures';

test('Backdated billing → in QA Grocery → set Sale BackDate Billing = Yes → pick QA_Item_GST5 → save → set Sale BackDate Billing = No → Bill should save and stock/ledger should update correctly', { tag: ['@TC_SALE_033', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_033', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Grocery');
  // Precondition: back-dated sale bills allowed
  await app.setSetting('Sale BackDate Billing = Yes');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  await app.sleep(4);
  // Bill date
  await app.click('[id^=txtbillDate]');
  await app.press('Control+a', { target: '[id^=txtbillDate]' });
  await app.press('1', { target: '[id^=txtbillDate]' });
  await app.press('7', { target: '[id^=txtbillDate]' });
  await app.press('-', { target: '[id^=txtbillDate]' });
  await app.press('1', { target: '[id^=txtbillDate]' });
  await app.press('1', { target: '[id^=txtbillDate]' });
  await app.press('-', { target: '[id^=txtbillDate]' });
  await app.press('2', { target: '[id^=txtbillDate]' });
  await app.press('0', { target: '[id^=txtbillDate]' });
  await app.press('2', { target: '[id^=txtbillDate]' });
  await app.press('6', { target: '[id^=txtbillDate]' });
  // Date 17-11-2026 (yesterday)
  await app.press('Tab', { target: '[id^=txtbillDate]' });
  await app.sleep(4);
  // Back to Party (Cash Account); cursor goes to Product
  await app.click('[formcontrolname="ledgerName"]');
  await app.sleep(2);
  // Back date accepted
  await app.assertValue('[id^=txtbillDate]', '17-11-2026');
  // Click the Product cell of row 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Open the item list from Product cell (row 1)
  await app.press('Enter', { target: '#txt-itemLinkID-0', note: 'Open the item list from Product cell (row 1)' });
  await app.waitText('Select Item');
  // Item list loaded
  await app.waitText('Sample Item');
  await app.sleep(2);
  // Search QA_Item_GST5 (new QA_ items now come first in the list)
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(2);
  // Item found in the list
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST5")]');
  // QA_Item_GST5 (3rd in list, stock 20)
  await app.press('Enter', { target: 'input#searchItems', note: 'QA_Item_GST5 (3rd in list, stock 20)' });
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
  // Customer Name (mandatory in QA Grocery)
  await app.fill('[formcontrolname="PatientName"]', 'QA_Cust033');
  // Save
  await app.press('F10');
  await app.sleep(1);
  // Save (second F10 from Bill Discount)
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Save payment
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Saved
  await app.waitText('Sale Bill Saved Successfully');
  await app.waitText('Select Format');
  // Close print popup; a new bill opens
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  await app.sleep(3);
  // New bill: leave the date, cursor to Product
  await app.click('[formcontrolname="ledgerName"]');
  await app.sleep(2);
  // Click the Product cell of row 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Open the item list on the new bill
  await app.press('Enter', { target: '#txt-itemLinkID-0', note: 'Open the item list on the new bill' });
  // Item list loaded (it keeps the last search)
  await app.waitText('QA_Item_GST5');
  await app.sleep(1);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST5")]');
  // Stock of QA_Item_GST5 is no longer 20 (it was 20 before these back-dated bills)
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST5")]/div[@col-id="Opening"][contains(.,"20.00")]', { note: 'Stock of QA_Item_GST5 is no longer 20 (it was 20 before these back-dated bills)' });
  await app.screenshot('TC_SALE_033');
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
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Put the setting back
    await app.setSetting('Sale BackDate Billing = No');
  });
});
