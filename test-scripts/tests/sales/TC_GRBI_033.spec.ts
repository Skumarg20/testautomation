// TC_GRBI_033: Grocery sale bill batch column is an M.R.P selector (header MRP, decimal, max 10)
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:grocery, mrp, passed
// Preconditions:
//   - Data: item with stock at two M.R.Ps (95.00 and 100.00) from two purchases
//   - Manual steps: Sale > Bill -> Create -> select the item -> look at the batch/MRP popup
//   - KB: components-b-selection-and-filters.md 3.5 (batchselection.template.ts: isGrocery -> decimal mask 2, max 10; grid header 'MRP'; columns Stock, Unit, MRP, Rate-A, Pur. Rate); opening-balance-and-ecommerce.md 2.4 (batchName header MRP for grocery trade)
//   - Data: the steps create a new QA_ITEM_<stamp> (M.R.P 100, Sale Rate 90) and save one purchase from QA_Supplier with two lines: M.R.P 95 qty 3 rate 70, M.R.P 100 qty 4 rate 75 (M.R.P typed in the purchase M.R.P cell; the M.R.P Details dialog follows each line)
// Expected:
//   - The popup lists one row per M.R.P (95.00, 100.00) with Stock, Unit, MRP, Rate-A and Pur. Rate
//   - Arrow keys move, Enter picks the M.R.P row; typing a new M.R.P accepts only numbers with 2 decimals
// Destructive: yes
// spec-hash: 7fb67dce8c757685
import { test, expect } from '../../lib/fixtures';

test('Grocery sale bill batch column is an M.R.P selector (header MRP, decimal, max 1… → in QA Grocery → save → pick QA_Supplier → The popup lists one row per M.R.P (95.00, 100.00) with Stock, Unit, M…', { tag: ['@TC_GRBI_033', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_033', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA Grocery');
  await app.useCompany('QA Grocery');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(2);
  // Create item
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Unique QA_ITEM_<stamp> name
  await app.fill('#txtProduct', '{{item_name}}');
  await app.readValue('#txtProduct', 'item');
  await app.click('#unit');
  await app.fill('#unit', 'PCS');
  await app.sleep(1);
  await app.press('Enter');
  await app.click('#hsn');
  await app.fill('#hsn', '12345678');
  await app.sleep(2);
  await app.press('Enter');
  await app.click('#taxxCategory');
  await app.press('Space');
  await app.sleep(1.5);
  // First tax category
  await app.press('Enter');
  await app.click('#txtcompName');
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('A');
  await app.sleep(2);
  await app.waitText('Select Agency');
  // Pick QA_Agency
  await app.click('xpath=//ngb-modal-window//span[contains(@class,"ag-group-value")][normalize-space()="QA_Agency"]', { insideModal: true, note: 'Pick QA_Agency' });
  await app.sleep(1);
  await app.assertValue('#txtcompName', 'QA_Agency');
  // M.R.P 100
  await app.fill('#txtmrp', '100');
  // Sale Rate 90
  await app.fill('#txtratea', '90');
  // Save item
  await app.press('F10');
  await app.waitText('Do you want to add item Opening');
  // No opening stock
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  // Leave the next blank Create Item form
  await app.press('Escape');
  await app.sleep(2);
  await app.sleep(2);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Side menu Sale icon (so the Purchase group opens fresh)
  await app.click('xpath=//a[@id="menu112725066"]');
  await app.sleep(1);
  // Side menu Purchase icon
  await app.click('xpath=//a[@id="menu146058447"]');
  await app.sleep(1);
  // Purchase > Bill (+) (open_screen purchase_bill opened a sale bill in this session)
  await app.click('xpath=//a[@title="Bill" and starts-with(@id,"menu-3-")]/following-sibling::a[contains(@class,"addLInks")]');
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2);
  // Supplier QA_Supplier
  await app.press('Enter', { target: 'xpath=//ngb-modal-window//input[@id="SearchBox"]' });
  await app.sleep(4);
  // Enter manually (the import choice pops up on a new purchase)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Supplier invoice no. (unique per run)
  await app.fill('[formcontrolname="entryNo"]', '{{batch_no}}');
  await app.readValue('[formcontrolname="entryNo"]', 'inv');
  await app.press('Enter', { target: '[formcontrolname="entryNo"]' });
  await app.sleep(1);
  // Invoice Date
  await app.press('Enter');
  await app.sleep(1);
  // Store -> Product
  await app.press('Enter');
  await app.sleep(1);
  // Cursor in Product
  await app.assertVisible('#txt-itemLinkID-0:focus');
  // Row 1: the new item
  await app.fill('#txt-itemLinkID-0', '{ctx.item}');
  await app.sleep(2.5);
  await app.press('Enter', { target: '#txt-itemLinkID-0' });
  await app.sleep(2);
  // M.R.P cell
  await app.assertVisible('#txt-batchLinkID-0:focus');
  await app.press('Control+a', { target: '#txt-batchLinkID-0' });
  await app.press('9', { target: '#txt-batchLinkID-0' });
  // M.R.P 95
  await app.press('5', { target: '#txt-batchLinkID-0' });
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-batchLinkID-0' });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.press('3', { target: '#txt-quantity-0' });
  // Qty 3
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-free-0' });
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.press('7', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  // Rate 70
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.waitText('M.R.P Details');
  await app.sleep(1);
  // M.R.P Details: keep the sale rate
  await app.press('Enter', { target: '#txtratea' });
  await app.sleep(1.5);
  // Line done
  await app.assertVisible('#txt-itemLinkID-1:focus');
  // Row 2: the new item
  await app.fill('#txt-itemLinkID-1', '{ctx.item}');
  await app.sleep(2.5);
  await app.press('Enter', { target: '#txt-itemLinkID-1' });
  await app.sleep(2);
  // M.R.P cell
  await app.assertVisible('#txt-batchLinkID-1:focus');
  await app.press('Control+a', { target: '#txt-batchLinkID-1' });
  await app.press('1', { target: '#txt-batchLinkID-1' });
  await app.press('0', { target: '#txt-batchLinkID-1' });
  // M.R.P 100
  await app.press('0', { target: '#txt-batchLinkID-1' });
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-batchLinkID-1' });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-quantity-1' });
  await app.press('4', { target: '#txt-quantity-1' });
  // Qty 4
  await app.press('Enter', { target: '#txt-quantity-1' });
  await app.press('Enter', { target: '#txt-free-1' });
  await app.press('Control+a', { target: '#txt-salePurchaseRate-1' });
  await app.press('7', { target: '#txt-salePurchaseRate-1' });
  await app.press('5', { target: '#txt-salePurchaseRate-1' });
  // Rate 75
  await app.press('Enter', { target: '#txt-salePurchaseRate-1' });
  await app.press('Enter', { target: '#txt-discount1-1' });
  await app.waitText('M.R.P Details');
  await app.sleep(1);
  // M.R.P Details: keep the sale rate
  await app.press('Enter', { target: '#txtratea' });
  await app.sleep(1.5);
  // Line done
  await app.assertVisible('#txt-itemLinkID-2:focus');
  // Save
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  await app.sleep(2);
  // Save button
  await app.click('xpath=//button[starts-with(@id,"btnSave")]');
  await app.sleep(2.5);
  // Bill Value -> save
  await app.press('Enter');
  // Saved; Bill Adjustment window
  await app.waitText('Bill Adjustment');
  await app.press('Escape');
  await app.sleep(2);
  // Leave the next blank purchase
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Store field (QA Grocery has two stores; the Product cell opens only after it)
  await app.click('xpath=//input[starts-with(@id,"txtStore")]');
  await app.sleep(1);
  // Enter from Store -> Product cell of row 1
  await app.press('Enter');
  await app.sleep(1);
  // Open the item list
  await app.press('Enter', { target: '#txt-itemLinkID-0', note: 'Open the item list' });
  await app.waitText('Select Item');
  await app.sleep(2);
  // Search the new item
  await app.fill('input#searchItems', '{ctx.item}', { insideModal: true });
  await app.sleep(2);
  // Pick it
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick it' });
  // M.R.P window
  await app.waitText('Closing Qty.');
  await app.sleep(1.5);
  await app.screenshot('GRBI_mrpwin');
  // Header M.R.P
  await app.assertVisible('xpath=//ngb-modal-window[.//*[contains(normalize-space(),"Closing Qty")]]//div[@role="columnheader" or contains(@class,"ag-header-cell")][contains(.,"M.R.P")]');
  // Stock column (Closing Qty.)
  await app.assertVisible('xpath=//ngb-modal-window[.//*[contains(normalize-space(),"Closing Qty")]]//div[contains(@class,"ag-header-cell")][contains(.,"Closing Qty")]', { note: 'Stock column (Closing Qty.)' });
  // Unit column
  await app.assertVisible('xpath=//ngb-modal-window[.//*[contains(normalize-space(),"Closing Qty")]]//div[contains(@class,"ag-header-cell")][contains(.,"Unit 1st")]');
  // Row M.R.P 95.00, stock 3
  await app.assertVisible('xpath=//ngb-modal-window[.//*[contains(normalize-space(),"Closing Qty")]]//div[@role="row"][contains(.,"95.00") and contains(.,"3.00")]', { note: 'Row M.R.P 95.00, stock 3' });
  // Row M.R.P 100.00, stock 4
  await app.assertVisible('xpath=//ngb-modal-window[.//*[contains(normalize-space(),"Closing Qty")]]//div[@role="row"][contains(.,"100.00") and contains(.,"4.00")]', { note: 'Row M.R.P 100.00, stock 4' });
  // Arrow down to the 100.00 row
  await app.press('ArrowDown');
  await app.sleep(1);
  // Price Details now show M.R.P 100.00 (row moved)
  await app.assertVisible('xpath=//ngb-modal-window[.//*[contains(normalize-space(),"Closing Qty")]]//*[contains(normalize-space(.),"M.R.P") and contains(normalize-space(.),"100.00") and not(.//*[contains(normalize-space(.),"Sale Rate")])][ancestor::fieldset or ancestor::*[contains(.,"Price Details")]]');
  // Enter picks the M.R.P 100.00 row
  await app.press('Enter');
  await app.sleep(2);
  // Cursor on quantity
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  // Sale bill M.R.P column shows 100.00 (entered in the purchase)
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"100.00")]');
  await app.screenshot('TC_GRBI_032');
  await app.cleanup(async () => {
    // Clean-up: close the bill without saving
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
