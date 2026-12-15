// TC_CSAL_136: Sale Bill list date filter (Today / This Month / custom) with Apply
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, list, filter, app_defect
// Preconditions:
//   - Data: bills today and last month
//   - Manual steps: Sale > Bill -> date filter This Month -> Apply; Today; custom range
//   - KB: careportal:309042, careportal:303045
//   - Data (made by the steps): today's cash bill QA_Item_GST5 x3 = 150.00, bill no read into {ctx.b}; the company has no bills in the previous month
// Expected:
//   - Only bills inside the chosen range are listed
// Known issue: yes
// Destructive: yes
// spec-hash: 070a661d3946057e
import { test, expect } from '../../lib/fixtures';

test('Sale Bill list date filter (Today / This Month / custom) with Apply → in QA Billing General → pick QA_Item_GST5 → save → Only bills inside the chosen range are listed', { tag: ['@TC_CSAL_136', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_136', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.readValue('[formcontrolname="entryNo"]', 'b');
  await app.sleep(2);
  // Product cell (closes an auto-opened list)
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST5"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('3', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '3');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  await app.sleep(6);
  // Save (F10 / End Save button)
  await app.click('xpath=//button[contains(normalize-space(),"F10") and contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(5);
  // Save again if the first click came too early (blocked by the Print popup otherwise)
  await app.click('xpath=//button[contains(normalize-space(),"F10") and contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(3);
  // Saved (Print popup)
  await app.waitText('Select Format');
  await app.press('Escape');
  await app.sleep(3);
  // Close
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Sale bill list (opens on Today)
  await app.press('Alt+M');
  await app.sleep(7);
  // Today: today's bill listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.b}"]]');
  // Date filter drop-down
  await app.click('xpath=//div[contains(@class,"dropdown")][.//button[@id="listFilter"]]/button[contains(@class,"dropdown-toggle")]');
  await app.sleep(1.5);
  // This Month
  await app.click('xpath=//a[contains(@class,"dropdown-item") and normalize-space()="This Month"]');
  await app.sleep(5);
  // This Month: today's bill listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.b}"]]');
  // Date filter drop-down
  await app.click('xpath=//div[contains(@class,"dropdown")][.//button[@id="listFilter"]]/button[contains(@class,"dropdown-toggle")]');
  await app.sleep(1.5);
  // Custom from yesterday
  await app.fill('xpath=//input[@id="txtfromDate"]', '{today-1}', { insideModal: true });
  // Custom to yesterday
  await app.fill('xpath=//input[@id="txttoDate"]', '{today-1}', { insideModal: true });
  // Apply
  await app.click('xpath=//button[normalize-space()="Apply"]', { insideModal: true });
  await app.sleep(5);
  // Custom yesterday..yesterday: today's bill not listed
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.b}"]]');
  // Date filter drop-down
  await app.click('xpath=//div[contains(@class,"dropdown")][.//button[@id="listFilter"]]/button[contains(@class,"dropdown-toggle")]');
  await app.sleep(1.5);
  // Today
  await app.click('xpath=//a[contains(@class,"dropdown-item") and normalize-space()="Today"]');
  await app.sleep(5);
  // Today again: listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.b}"]]');
  // Date filter drop-down
  await app.click('xpath=//div[contains(@class,"dropdown")][.//button[@id="listFilter"]]/button[contains(@class,"dropdown-toggle")]');
  await app.sleep(1.5);
  // Previous Month
  await app.click('xpath=//a[contains(@class,"dropdown-item") and normalize-space()="Previous Month"]');
  await app.sleep(5);
  await app.screenshot('TC_CSAL_136');
  // Previous Month (no bills in it): today's bill must not be listed
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.b}"]]');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
