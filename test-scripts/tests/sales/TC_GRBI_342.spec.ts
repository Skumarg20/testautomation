// TC_GRBI_342: Bill Value scheme is not applied automatically; Load Scheme is needed
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:grocery, trade:billing, schemes, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: active scheme 'Bill 1500 Flat 15' (Bill Value - Free/Discount, '<>' From 1500 To 2500, Discount % 15)
//   - Manual steps: Sale bill -> items worth 2000.00 -> do not press Load Scheme -> look at Bill discount
//   - KB: careportal:309434 ('The scheme does not load automatically; the user must click on Load Scheme to apply it')
// Expected:
//   - No bill-value discount is applied until Load Scheme is used
// Destructive: yes
// spec-hash: 68735b584f4116c5
import { test, expect } from '../../lib/fixtures';

test('Bill Value scheme is not applied automatically; Load Scheme is needed → in QA GST Grocery → set Sales Promotions = Yes → No bill-value discount is applied until Load Scheme is used', { tag: ['@TC_GRBI_342', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_342', createsData: true });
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
  await app.fill('#txtSchemeName', 'QA_Sch342_{{batch_no}}');
  await app.readValue('#txtSchemeName', 'sch');
  await app.select('#ddlSchemeType', 'Bill Value - Free/Discount');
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
  // From 1500
  await app.fill('#txt-fromquantity-0', '1500', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  // To 2500
  await app.fill('#txt-toquantity-0', '2500', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
  // Offer Discount %
  await app.select('#drp-offertype-0', 'Discount %');
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  // Offer value 15
  await app.fill('#txt-freequantity-0', '15', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  // Close a window that opens for the next line
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.screenshot('TC_GRBI_342_scheme');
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
  // Qty 20
  await app.press('2', { target: '#txt-quantity-0' });
  await app.press('0', { target: '#txt-quantity-0' });
  await app.assertValue('#txt-quantity-0', '20');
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
  await app.sleep(2);
  // No bill-value discount without Load Scheme: 2000 + 5% = 2100.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(translate(.,",",""),"2100.00")]');
  // 15% not applied automatically
  await app.assertNotVisible('xpath=//div[contains(@class,"bill-value-text")][contains(translate(.,",",""),"1785.00")]');
  await app.screenshot('TC_GRBI_342_before');
  // Load Scheme
  await app.click('xpath=//button[contains(normalize-space(),"Load Scheme")]');
  await app.waitText('Applicable Scheme');
  await app.sleep(2);
  // Discount offered only through Load Scheme (green tick)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="{ctx.sch}"]]//action//span[starts-with(@id,"GridApplybtn")]');
  // Apply
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="{ctx.sch}"]]//action//span[starts-with(@id,"GridApplybtn")]', { insideModal: true });
  await app.sleep(3);
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  await app.sleep(1);
  // After Load Scheme the 15% appears
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(translate(.,",",""),"1785.00")]');
  await app.screenshot('TC_GRBI_342');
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
