// TC_CSAL_102: Pending quotation item window has no batch column
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, quotation, ui, passed
// Preconditions:
//   - Data: pending QA_ quotation
//   - KB: sales-purchase/10 F4 (batchName hidden for Quotation, pending.challanorder.component.ts:226)
//   - Setting: Sale Quotation = Yes (set by the steps, put back to No at the end; QA Billing General default No)
//   - Data: the steps save a quotation for QA_Pg_17 (QA_Item_GST12 4 x 100, Disc 10% = 360) and leave it pending
// Expected:
//   - Pending Quotation Item window lists items without a Batch column
// Destructive: yes
// spec-hash: 8b21c029c23be183
import { test, expect } from '../../lib/fixtures';

test('Pending quotation item window has no batch column → in QA Billing General → set Sale Quotation = Yes → save → set Sale Quotation = No → Pending Quotation Item window lists items without a Batch column', { tag: ['@TC_CSAL_102', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_102', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // Quotation menu needs Sale Quotation = Yes
  await app.setSetting('Sale Quotation = Yes');
  await app.waitText('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // Side menu icon Purchase (Sale group remembers open/closed)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle")][.//*[local-name()="title" and text()="Purchase"]]');
  await app.sleep(1);
  // Side menu icon Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle")][.//*[local-name()="title" and text()="Sale"]]');
  await app.sleep(1.5);
  // Sale > Quotation (+)
  await app.click('xpath=//a[@title="Quotation" and starts-with(@id,"menu-2-")]/following-sibling::a[contains(@class,"addLInks")]');
  await app.sleep(6);
  await app.waitText('Quotation No.');
  await app.sleep(2);
  // Number of the test quotation
  await app.readValue('[formcontrolname="entryNo"]', 'q');
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_17', { insideModal: true });
  await app.sleep(2.5);
  // Party QA_Pg_17
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_17"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Pg_17');
  await app.sleep(2);
  // Product cell (closes an auto-opened list)
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('4', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '4');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-discount1-0' });
  await app.press('1', { target: '#txt-discount1-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-discount1-0' });
  await app.sleep(0.3);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  await app.assertText('360.00');
  await app.clickText('Quotation No.');
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.waitText('Select Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  // Close
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Side menu icon Purchase (Sale group remembers open/closed)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle")][.//*[local-name()="title" and text()="Purchase"]]');
  await app.sleep(1);
  // Side menu icon Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle")][.//*[local-name()="title" and text()="Sale"]]');
  await app.sleep(1.5);
  // Sale > Order (+)
  await app.click('xpath=//a[@title="Order" and starts-with(@id,"menu-2-")]/following-sibling::a[contains(@class,"addLInks")]');
  await app.sleep(6);
  await app.waitText('Order No.');
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_17', { insideModal: true });
  await app.sleep(2.5);
  // Party QA_Pg_17
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_17"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  await app.waitText('Pending Quotation of');
  // Tick the test quotation
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[normalize-space()="{ctx.q}"]]//input[@type="checkbox"] | //ngb-modal-window//div[@role="row"][.//div[normalize-space()="{ctx.q}"]]//span[contains(@class,"checkbox")]', { insideModal: true });
  await app.sleep(1);
  // Pending quotation -> item window
  await app.press('F10');
  await app.waitText('Pending Quotation Item');
  // Group of the test quotation
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space()="Quotation No.{ctx.q} Date: {today}"]');
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space(text())="Item Description"]');
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space(text())="Qty."]');
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space(text())="Rate"]');
  // No Batch column for a quotation
  await app.assertNotVisible('xpath=//ngb-modal-window//*[contains(normalize-space(text()),"Batch")]', { note: 'No Batch column for a quotation' });
  await app.screenshot('TC_CSAL_102');
  // Close the item window
  await app.press('Escape');
  await app.sleep(1.5);
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.cleanup(async () => {
    // Close
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    // Put the setting back
    await app.setSetting('Sale Quotation = No');
  });
});
