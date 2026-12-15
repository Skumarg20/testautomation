// TC_SALE_079: Check whole convert process quotation to order to challan to bill. Also check all discounts and values are loading properly
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-035 (Sale checklist row 35)
//   - Group: Stock effect
//   - Needs: any trade
//   - Settings: Sale Quotation = Yes and Sale Challan = Yes (set by the steps, both put back to No at the end); Sale Order = Yes; Load Pending Challan = Selection; Pick Rate/Discount from Sale Order (4353) = default No
//   - Data: the steps create quotation -> order -> challan -> bill for QA_Pg_16 (QA_Item_GST12 4 x 100, Disc 10%); the bill is saved
// Expected:
//   - Quotation 4 x 100 with Disc 10% = 360.00
//   - Sale Order made from 'Pending Quotation' loads qty 4, Disc 10.00, Invoice Value 360.00
//   - Sale Challan made from 'Pending Orders' loads qty 4, rate 100; with Pick Rate/Discount from Sale Order = No the discount is re-picked from the item master (0.00), Invoice Value 400.00
//   - Sale Challan list > Convert To Bill opens a bill for QA_Pg_16 with qty 4 and 400.00; after saving, the challan is no longer listed
// Destructive: yes
// spec-hash: 659e998852a8fde9
import { test, expect } from '../../lib/fixtures';

test('Check whole convert process quotation to order to challan to bill. Also check a… → in QA Billing General → set Sale Quotation = Yes → set Sale Challan = Yes → Quotation 4 x 100 with Disc 10% = 360.00', { tag: ['@TC_SALE_079', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_079', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['Sale Order = Yes', 'Load Pending Challan = Selection', 'Pick Rate/Discount from Sale Order = default No'] });
  // Precondition: Sale Order = Yes
  await app.ensureSetting('Sale Order = Yes', { optionalEnv: true });
  // Precondition: Load Pending Challan = Selection
  await app.ensureSetting('Load Pending Challan = Selection', { optionalEnv: true });
  // Precondition: Pick Rate/Discount from Sale Order = default No
  await app.ensureSetting('Pick Rate/Discount from Sale Order = default No', { optionalEnv: true, note: 'Precondition: Pick Rate/Discount from Sale Order = default No' });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.setSetting('Sale Quotation = Yes');
  await app.waitText('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.setSetting('Sale Challan = Yes');
  await app.waitText('QA Billing General');
  await app.assertSetting('Load Pending Challan = Selection');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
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
  await app.readValue('[formcontrolname="entryNo"]', 'q');
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_16', { insideModal: true });
  await app.sleep(2.5);
  // Party QA_Pg_16
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_16"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Pg_16');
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
  // Invoice Value 360.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"360.00")]');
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
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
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
  await app.sleep(2);
  await app.readValue('[formcontrolname="entryNo"]', 'o');
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_16', { insideModal: true });
  await app.sleep(2.5);
  // Party QA_Pg_16
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_16"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  await app.waitText('Pending Quotation of');
  // Tick {ctx.q}
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[normalize-space()="{ctx.q}"]]//span[contains(@class,"checkbox")]', { insideModal: true });
  await app.sleep(1);
  await app.press('F10');
  await app.waitText('Pending Quotation Item');
  await app.sleep(1);
  // Load the items
  await app.press('F10');
  await app.sleep(4);
  // itemLinkID QA_Item_GST12
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // quantity 4.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"4.00")]');
  // Quotation discount 10% kept in the order
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1" and contains(.,"10.00")]');
  // Invoice Value 360.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"360.00")]');
  await app.screenshot('TC_SALE_079_order');
  await app.clickText('Order No.');
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.waitText('Select Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  // Close
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New Sale Challan
  await app.press('Alt+C');
  await app.waitText('Challan No.');
  await app.sleep(3);
  await app.readValue('[formcontrolname="entryNo"]', 'c');
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_16', { insideModal: true });
  await app.sleep(2.5);
  // Party QA_Pg_16
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_16"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  await app.waitText('Pending Orders of');
  // Tick {ctx.o}
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[normalize-space()="{ctx.o}"]]//span[contains(@class,"checkbox")]', { insideModal: true });
  await app.sleep(1);
  await app.press('F10');
  await app.waitText('Pending Order Item');
  await app.sleep(1);
  // Load the items
  await app.press('F10');
  await app.sleep(4);
  // itemLinkID QA_Item_GST12
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // quantity 4.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"4.00")]');
  // salePurchaseRate 100.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate" and contains(.,"100.00")]');
  // Pick Rate/Discount from Sale Order = No: discount re-picked from the item master (0)
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1" and contains(.,"0.00")]', { note: 'Pick Rate/Discount from Sale Order = No: discount re-picked from the item master (0)' });
  // Invoice Value 400.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"400.00")]');
  await app.screenshot('TC_SALE_079_challan');
  await app.clickText('Challan No.');
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.waitText('Select Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  // Close
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Side menu icon Purchase (Sale group remembers open/closed)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle")][.//*[local-name()="title" and text()="Purchase"]]');
  await app.sleep(1);
  // Side menu icon Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle")][.//*[local-name()="title" and text()="Sale"]]');
  await app.sleep(1.5);
  // Sale > Challan
  await app.click('xpath=//a[@title="Challan" and starts-with(@id,"menu-2-")]');
  await app.sleep(6);
  await app.waitText('Sale Challan List');
  // Move the mouse off the side menu (closes its flyout)
  await app.hover('xpath=//button[contains(normalize-space(),"Bulk Action")]');
  await app.sleep(3);
  // Focus the test challan row
  await app.click('xpath=(//div[@row-index][.//div[@col-id="entryNo" and contains(.,"{ctx.c}")]])[last()]//div[@col-id="entryNo"]');
  await app.assertVisible('xpath=(//div[@row-index][.//div[@col-id="entryNo" and contains(.,"{ctx.c}")]])[last()][contains(.,"400.00")]');
  // Row menu
  await app.click('xpath=(//div[@row-index][.//div[@col-id="entryNo" and contains(.,"{ctx.c}")]])[last()]//button[last()]');
  await app.clickText('Convert To Bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Pg_16');
  // itemLinkID QA_Item_GST12
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // quantity 4.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="quantity" and contains(.,"4.00")]');
  // Invoice Value 400.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"400.00")]');
  await app.screenshot('TC_SALE_079_bill');
  await app.clickText('Bill No.');
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.waitText('Select Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  await app.waitText('Sale Challan List');
  await app.sleep(2);
  // Challan converted (no longer listed)
  await app.assertNotVisible('xpath=//div[@row-index][.//div[@col-id="entryNo" and contains(.,"{ctx.c}")]]');
  await app.cleanup(async () => {
    // Close
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.setSetting('Sale Challan = No');
    await app.press('Alt+H');
    // Put the settings back
    await app.setSetting('Sale Quotation = No');
  });
});
