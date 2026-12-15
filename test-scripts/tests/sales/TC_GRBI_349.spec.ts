// TC_GRBI_349: Bill Quantity scheme gives discount by total bill quantity slab
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, schemes, calculation, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: Bill Quantity - Free/Discount scheme with slabs 5-10 Discount 25%, 11-20 Disc Rs 1200, 21+ Free Qty 1
//   - Manual steps: Sale bill with 3 different grocery items totalling 8 pieces worth 800.00 -> Load Scheme -> green Action
//   - Open question: is a Bill Quantity scheme applied automatically or only by Load Scheme like Bill Value? Re-check 2026-11-17: careportal:309434 says a Bill Value scheme does not load automatically (Load Scheme needed); onedrive Scheme status.xlsx has a Manual/Auto load column per scheme type but the row is cut off in the KB result.
//   - KB: Scheme_Management_v1.0.3.docx Fig 1.6 (From Qty 5-10 25%, 11-20 Rs 1200, 21 free 1); v1.0.1 Bill Quantity field table (From min 1, To > From)
// Expected:
//   - 8 pieces -> 25% discount = 200.00 on 800.00
// Destructive: yes
// spec-hash: 14a639ae1340ccc3
import { test, expect } from '../../lib/fixtures';

test('Bill Quantity scheme gives discount by total bill quantity slab → in QA GST Grocery → set Sales Promotions = Yes → 8 pieces -> 25% discount = 200.00 on 800.00', { tag: ['@TC_GRBI_349', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_349', createsData: true });
  await app.useCompany('QA GST Grocery');
  await app.press('Alt+H');
  await app.sleep(3);
  // Master > Sales Promotions and Load Scheme need it
  await app.setSetting('Sales Promotions = Yes');
  // Exclusive GST so the footer figures are exact
  await app.setSetting('Calculation Type in Sale #1 = Exclusive');
  await app.press('Alt+H');
  await app.sleep(3);
  await app.press('Alt+h');
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Sales Prom
  await app.fill('input[placeholder="Type to search"]', 'Sales Prom', { insideModal: true });
  await app.sleep(2);
  // Open Master / Sales Promotions
  await app.click('xpath=//p[normalize-space()="Master / Sales Promotions"]', { insideModal: true });
  await app.waitText('Scheme Management');
  await app.sleep(2);
  // Create/F2: new scheme
  await app.press('F2');
  await app.waitText('Create Scheme');
  await app.sleep(2);
  // Scheme name, unique per run
  await app.fill('#txtSchemeName', 'QA_Sch349_{{batch_no}}');
  await app.readValue('#txtSchemeName', 'sch');
  await app.select('#ddlSchemeType', 'Bill Quantity - Free/Discount');
  await app.sleep(1.5);
  // Applicability: From Date
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]');
  await app.sleep(1);
  // Second click starts editing
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="fromdate"]');
  await app.assertVisible('#txt-fromdate-0');
  await app.sleep(1);
  await app.fill('#txt-fromdate-0', '{today}', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
  // To Date today
  await app.fill('#txt-todate-0', '{today}', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
  // From Time 12:00 am
  await app.press('Enter');
  await app.sleep(1);
  // To Time 11:59 pm
  await app.press('Enter');
  await app.sleep(1);
  // Days: All
  await app.select('#drp-days-0', 'All');
  await app.press('Enter');
  await app.sleep(1.5);
  // Go to Grid (if the bill-level type has it)
  await app.click('xpath=//button[normalize-space()="Go to Grid"]', { optional: true });
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Basis
  await app.select('#drp-basis-0', '<>', { optional: true });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  // From 5
  await app.fill('#txt-fromquantity-0', '5', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  // To 10
  await app.fill('#txt-toquantity-0', '10', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
  // Offer Discount %
  await app.select('#drp-offertype-0', 'Discount %');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  // Offer value 25
  await app.fill('#txt-freequantity-0', '25', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  // Close a window that opens for the next line
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.screenshot('TC_GRBI_349_scheme');
  // Save the scheme
  await app.press('F10');
  await app.waitText('Scheme Management');
  await app.sleep(2);
  // New scheme listed, Active
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.sch}"]][contains(.,"Active")]');
  await app.press('Alt+H');
  await app.sleep(3);
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Party list opens
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Wait for the cursor to reach the first product cell
  await app.sleep(4);
  // Type QA_Item_GST5 (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_GST5 (opens the item list)' });
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('5');
  await app.sleep(1.5);
  // List filtered
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST5"]');
  // Take the item
  await app.press('Enter');
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  // Take the M.R.P lot
  await app.press('Enter');
  await app.sleep(1);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A', { target: '#txt-quantity-0' });
  // Qty 3
  await app.press('3', { target: '#txt-quantity-0' });
  await app.assertValue('#txt-quantity-0', '3');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Free 0 (column shown with Sales Promotions)
  await app.press('Enter', { target: '#txt-free-0', optional: true });
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  // Rate 100
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.assertValue('#txt-salePurchaseRate-0', '100');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // 'Update Change Rate' popup: Don't Store
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Disc: next line
  await app.press('Enter', { target: '#txt-discount1-0', optional: true });
  await app.sleep(1.5);
  // Product cell row 2
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"]', { optional: true });
  // Type QA_Item_GST12 (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_GST12 (opens the item list)' });
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('2');
  await app.sleep(1.5);
  // List filtered
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take the item
  await app.press('Enter');
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  // Take the M.R.P lot
  await app.press('Enter');
  await app.sleep(1);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-1');
  await app.press('Control+A', { target: '#txt-quantity-1' });
  // Qty 3
  await app.press('3', { target: '#txt-quantity-1' });
  await app.assertValue('#txt-quantity-1', '3');
  await app.press('Enter', { target: '#txt-quantity-1' });
  await app.sleep(1);
  // Free 0 (column shown with Sales Promotions)
  await app.press('Enter', { target: '#txt-free-1', optional: true });
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-salePurchaseRate-1' });
  // Rate 100
  await app.press('1', { target: '#txt-salePurchaseRate-1' });
  await app.press('0', { target: '#txt-salePurchaseRate-1' });
  await app.press('0', { target: '#txt-salePurchaseRate-1' });
  await app.assertValue('#txt-salePurchaseRate-1', '100');
  await app.press('Enter', { target: '#txt-salePurchaseRate-1' });
  await app.sleep(1.5);
  // 'Update Change Rate' popup: Don't Store
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Disc: next line
  await app.press('Enter', { target: '#txt-discount1-1', optional: true });
  await app.sleep(1.5);
  // Product cell row 3
  await app.click('xpath=//div[@row-index="2"]//div[@col-id="itemLinkID"]', { optional: true });
  // Type QA_Item_GST18 (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_GST18 (opens the item list)' });
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('8');
  await app.sleep(1.5);
  // List filtered
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST18"]');
  // Take the item
  await app.press('Enter');
  // M.R.P lot window
  await app.waitText('Closing Qty.');
  // Take the M.R.P lot
  await app.press('Enter');
  await app.sleep(1);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-2');
  await app.press('Control+A', { target: '#txt-quantity-2' });
  // Qty 2
  await app.press('2', { target: '#txt-quantity-2' });
  await app.assertValue('#txt-quantity-2', '2');
  await app.press('Enter', { target: '#txt-quantity-2' });
  await app.sleep(1);
  // Free 0 (column shown with Sales Promotions)
  await app.press('Enter', { target: '#txt-free-2', optional: true });
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-salePurchaseRate-2' });
  // Rate 100
  await app.press('1', { target: '#txt-salePurchaseRate-2' });
  await app.press('0', { target: '#txt-salePurchaseRate-2' });
  await app.press('0', { target: '#txt-salePurchaseRate-2' });
  await app.assertValue('#txt-salePurchaseRate-2', '100');
  await app.press('Enter', { target: '#txt-salePurchaseRate-2' });
  await app.sleep(1.5);
  // 'Update Change Rate' popup: Don't Store
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Disc: next line
  await app.press('Enter', { target: '#txt-discount1-2', optional: true });
  await app.sleep(1.5);
  await app.sleep(2);
  // Record if the discount applied without Load Scheme
  await app.screenshot('TC_GRBI_349_before');
  // Load Scheme
  await app.click('xpath=//button[contains(normalize-space(),"Load Scheme")]');
  await app.waitText('Applicable Scheme');
  await app.sleep(2);
  // 8 pieces in 5-10 slab: green tick
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="{ctx.sch}"]]//action//span[starts-with(@id,"GridApplybtn")]');
  // Apply
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="{ctx.sch}"]]//action//span[starts-with(@id,"GridApplybtn")]', { insideModal: true });
  await app.sleep(3);
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  await app.sleep(1);
  // 25% discount = 200.00 on 800.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Disc")][contains(.,"200.00")]');
  await app.screenshot('TC_GRBI_349');
  await app.cleanup(async () => {
    // Close the bill without saving
    await app.press('Escape');
    await app.sleep(1.5);
    await app.clickText('Yes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Leave the unsaved bill
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.sleep(3);
    // Mouse over the side menu
    await app.hover('#lft-dropdown');
    await app.sleep(1);
    // Menu search: Sales Prom
    await app.fill('input[placeholder="Type to search"]', 'Sales Prom', { insideModal: true });
    await app.sleep(2);
    // Open Master / Sales Promotions
    await app.click('xpath=//p[normalize-space()="Master / Sales Promotions"]', { insideModal: true });
    await app.waitText('Scheme Management');
    await app.sleep(2);
    // Delete the scheme of this run
    await app.click('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.sch}"]]//button[contains(@class,"del")]', { optional: true });
    await app.waitText('Are you sure you want to delete the selected Record?', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(3);
    // Back to the grocery default
    await app.setSetting('Calculation Type in Sale #1 = Inclusive');
    // Put back (QA baseline No)
    await app.setSetting('Sales Promotions = No');
  });
});
