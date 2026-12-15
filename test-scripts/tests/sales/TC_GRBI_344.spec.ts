// TC_GRBI_344: Bill Value 15% discount - GST is charged on the value after the scheme discount
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, schemes, calculation, gst, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: one item 'Dry Fruit Pack' rate 2000.00, GST 5% exclusive; scheme 'Bill 1500 Flat 15' applied
//   - Open question: is the Bill Value scheme discount posted through the bill discount slab path (tax on amount minus bill discount)? Re-check 2026-11-17: no KB source found.
//   - KB: 07-discount-hierarchy.md 2.7 (bill slabs on the remainder; tax on totalamountfortax - billDisc, exclusive); careportal:309434
// Expected:
//   - Taxable 1700.00, GST 85.00, invoice value 1785.00
// Destructive: yes
// spec-hash: b0e63cb25aa8cd83
import { test, expect } from '../../lib/fixtures';

test('Bill Value 15% discount - GST is charged on the value after the scheme discount → in QA GST Grocery → set Sales Promotions = Yes → Taxable 1700.00, GST 85.00, invoice value 1785.00', { tag: ['@TC_GRBI_344', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_344', createsData: true });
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
  await app.fill('#txtSchemeName', 'QA_Sch344_{{batch_no}}');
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
  await app.screenshot('TC_GRBI_344_scheme');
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
  // Qty 1
  await app.press('1', { target: '#txt-quantity-0' });
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Free 0 (column shown with Sales Promotions)
  await app.press('Enter', { target: '#txt-free-0', optional: true });
  await app.sleep(1);
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  // Rate 2000
  await app.press('2', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.assertValue('#txt-salePurchaseRate-0', '2000');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // 'Update Change Rate' popup: Don't Store
  await app.click('xpath=//ngb-modal-window//button[starts-with(normalize-space(),"Don")]', { optional: true, insideModal: true });
  await app.sleep(1);
  // Disc: next line
  await app.press('Enter', { target: '#txt-discount1-0', optional: true });
  await app.sleep(1.5);
  // Load Scheme
  await app.click('xpath=//button[contains(normalize-space(),"Load Scheme")]');
  await app.waitText('Applicable Scheme');
  await app.sleep(2);
  // Green Action on the scheme
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space()="{ctx.sch}"]]//action//span[starts-with(@id,"GridApplybtn")]', { insideModal: true });
  await app.sleep(3);
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
  await app.sleep(1);
  // CGST 2.5% of 1700 = 42.50 (GST 85.00 total)
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][contains(.,"42.50")]');
  // SGST 42.50
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][contains(.,"42.50")]');
  // Invoice value 1785.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(translate(.,",",""),"1785.00")]');
  // GST not charged on 2000.00
  await app.assertNotVisible('xpath=//div[contains(@class,"bill-value-text")][contains(translate(.,",",""),"2100.00")]');
  await app.screenshot('TC_GRBI_344');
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
