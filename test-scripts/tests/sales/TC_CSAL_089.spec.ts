// TC_CSAL_089: Bulk convert selected Sale Orders into Sale Bills from the order list
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, sale-order, conversion, bulk, app_defect
// Preconditions:
//   - Data: two pending QA_ orders for different parties
//   - Manual steps: Sale > Order -> tick both -> Convert To Bill
//   - KB: careportal:309477; sales-purchase/10 F5d
//   - Data: the steps create two pending orders today: QA_Pg_14 (QA_Item_GST12 2 x 100 = 200) and QA_Pg_13 (QA_Item_GST18 3 x 100 = 300); 'Convert To Bill' appears on the Sale Order list once rows are ticked
// Expected:
//   - Success popup; both orders show Converted; two new bills in Sale > Bill list with the order items and amounts
//   - Stock reduces by the billed quantities
// Known issue: yes
// Destructive: yes
// spec-hash: 96f04ff87d4ac9a3
import { test, expect } from '../../lib/fixtures';

test('Bulk convert selected Sale Orders into Sale Bills from the order list → in QA Billing General → pick QA_Pg_14 → save → Success popup; both orders show Converted; two new bills in Sale > Bi…', { tag: ['@TC_CSAL_089', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_089', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA Billing General');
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
  // Number of the order for QA_Pg_14
  await app.readValue('[formcontrolname="entryNo"]', 'o1');
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_14', { insideModal: true });
  await app.sleep(2.5);
  // Party QA_Pg_14
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_14"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Pg_14');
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
  await app.press('2', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '2');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  await app.clickText('Order No.');
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.waitText('Select Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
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
  // Number of the order for QA_Pg_13
  await app.readValue('[formcontrolname="entryNo"]', 'o2');
  await app.click('[formcontrolname="ledgerName"]');
  // Open Select Party
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open Select Party' });
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Pg_13', { insideModal: true });
  await app.sleep(2.5);
  // Party QA_Pg_13
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_13"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Pg_13');
  await app.sleep(2);
  // Product cell (closes an auto-opened list)
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST18', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST18"]', { insideModal: true });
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
  await app.clickText('Order No.');
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10', { optional: true });
  await app.waitText('Select Format');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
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
  // Sale > Order
  await app.click('xpath=//a[@title="Order" and starts-with(@id,"menu-2-")]');
  await app.sleep(6);
  await app.waitText('Sale Order List');
  // Move off the side menu
  await app.hover('xpath=//button[contains(normalize-space(),"Create")]');
  await app.sleep(3);
  // Order 1 pending, 200.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.o1}"]][.//div[@col-id="Status" and normalize-space()="Pending"]][.//div[contains(.,"200.00")]]');
  // Order 2 pending, 300.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.o2}"]][.//div[@col-id="Status" and normalize-space()="Pending"]][.//div[contains(.,"300.00")]]');
  // Tick order 1
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.o1}"]]//span[contains(@class,"checkbox")]');
  await app.sleep(1);
  // Tick order 2
  await app.click('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.o2}"]]//span[contains(@class,"checkbox")]');
  await app.sleep(1);
  // Convert To Bill
  await app.click('xpath=//button[normalize-space()="Convert To Bill"]');
  await app.sleep(5);
  await app.screenshot('TC_CSAL_089_popup');
  // Bulk Convert popup
  await app.waitText('Resave Completed');
  // No error line in the Bulk Convert popup
  await app.assertNotVisible('xpath=//ngb-modal-window//*[contains(normalize-space(),"item detail not found")]');
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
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
  // Sale > Order
  await app.click('xpath=//a[@title="Order" and starts-with(@id,"menu-2-")]');
  await app.sleep(6);
  await app.waitText('Sale Order List');
  await app.hover('xpath=//button[contains(normalize-space(),"Create")]');
  await app.sleep(3);
  // Order 1 Converted
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.o1}"]][.//div[@col-id="Status" and normalize-space()="Converted"]]');
  // Order 2 Converted
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.o2}"]][.//div[@col-id="Status" and normalize-space()="Converted"]]');
  // Sale bill list
  await app.press('Alt+M');
  await app.sleep(6);
  // Bill for QA_Pg_14 200.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[contains(normalize-space(),"QA_Pg_14")]][.//div[contains(.,"200.00")]]');
  // Bill for QA_Pg_13 300.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[contains(normalize-space(),"QA_Pg_13")]][.//div[contains(.,"300.00")]]');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
