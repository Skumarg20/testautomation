// TC_GARM_056: Variant list shows only variants with balance stock in the bill's store
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:garment, sales, stock, passed
// Preconditions:
//   - Data: QA_Shirt S/Black stock 2, M/Red stock 0 (fully sold), L/Blue stock 3 in another store
//   - Settings: negative stock not allowed (Garment default)
//   - KB: 09-inventory-barcode-batch-serial.md 2.3 (getParamenterItemBarCode keeps rows with balanceQty > 0 and the requested store, :4431)
//   - Data used by the steps: Black/S 11110001 moved entirely Main Store -> Scrap Store with a Stock Transfer (deleted at the end); Black/S 11110005 keeps stock in Main Store
//   - Data (QA Garment setup 2026-11-19): item QA_Shirt (group Garment = Design/Color/Size) with variants from purchases QA-SH1 (11110001 Black/S MRP 350 rate 300, 11110002 Red/M 399/360, 11110003 Blue/L 450/400, 11110004 White/XL 369/330) and QA-SH2 (same four variants again as separate rows 11110005-11110008, 20/10/10/10 pcs)
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - Only S/Black is listed for Main Store
// Destructive: yes
// spec-hash: 9b072a00f544d39b
import { test, expect } from '../../lib/fixtures';

test('Variant list shows only variants with balance stock in the bill\'s store → in QA Garment → open Sale Bill → pick QA_Shirt → open Stock Transfer → save → Only S/Black is listed for Main Store', { tag: ['@TC_GARM_056', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_056', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Enter on the empty Barcode cell
  await app.press('Enter');
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Shirt', { insideModal: true });
  await app.sleep(2);
  // QA_Shirt found
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Shirt"]');
  // Enter on QA_Shirt opens its variant list
  await app.press('Enter', { note: 'Enter on QA_Shirt opens its variant list' });
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  // Before: Black/S 11110001 is offered (stock in Main Store)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]]//div[@col-id="BarCode" and contains(.,"11110001")]', { note: 'Before: Black/S 11110001 is offered (stock in Main Store)' });
  // 11110001 balance in Main Store
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="BarCode" and contains(.,"11110001")]]//div[@col-id="balanceQty"]', 'b1', { note: '11110001 balance in Main Store' });
  // Black/S 11110005 offered too
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]]//div[@col-id="BarCode" and contains(.,"11110005")]');
  await app.cleanup(async () => {
    // Close any open popup
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close the bill without saving
    await app.clickText('Close', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  // Stock > Stock Transfer (list)
  await app.openScreen('stock_transfer', { note: 'Stock > Stock Transfer (list)' });
  await app.waitText('Store Transfer List');
  // Create/F2: new Stock Transfer
  await app.press('F2', { note: 'Create/F2: new Stock Transfer' });
  await app.waitText('Stock Type');
  await app.sleep(3);
  // From Store = Main Store
  await app.select('#fromStore', 'Main Store');
  // To Store = Scrap Store (the second store)
  await app.select('#toStore', 'Scrap Store');
  // Enter from Stock Type (Manual) to the grid
  await app.press('Enter', { target: 'xpath=//select[starts-with(@id,"stockType")]', note: 'Enter from Stock Type (Manual) to the grid' });
  await app.sleep(1.5);
  // Cursor in the first Barcode cell
  await app.assertVisible('#txt-tmp_barcode-0:focus');
  // Scan 11110001 (Black/S)
  await app.fill('#txt-tmp_barcode-0', '11110001');
  await app.press('Enter');
  await app.sleep(3);
  // Variant window: Black/S row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"][.//div[@col-id="BarCode" and contains(.,"11110001")]]', { note: 'Variant window: Black/S row' });
  // Open the Qty cell
  await app.dblclick('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id="qty"]');
  await app.sleep(1);
  await app.assertVisible('#txt-qty-0:focus');
  // Qty = the whole Main Store balance
  await app.fill('#txt-qty-0', '{ctx.b1}', { insideModal: true, note: 'Qty = the whole Main Store balance' });
  await app.press('Enter');
  await app.sleep(1.5);
  // F10 commits the variant window
  await app.press('F10', { note: 'F10 commits the variant window' });
  await app.sleep(2.5);
  // Line QA_Shirt x balance
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="quantity" and contains(.,"{ctx.b1}")]]', { note: 'Line QA_Shirt x balance' });
  // Challan No.
  await app.readValue('[formcontrolname="entryNo"]', 'st');
  // Save the transfer
  await app.press('F10');
  await app.waitText('Store Transferred Successfully');
  await app.sleep(2);
  // Close the empty new transfer form
  await app.clickText('Close');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Enter on the empty Barcode cell
  await app.press('Enter');
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Shirt', { insideModal: true });
  await app.sleep(2);
  // QA_Shirt found
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Shirt"]');
  // Enter on QA_Shirt opens its variant list
  await app.press('Enter', { note: 'Enter on QA_Shirt opens its variant list' });
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  // 11110001: 0 in Main Store, stock only in Scrap Store -> not offered
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]]//div[@col-id="BarCode" and contains(.,"11110001")]', { note: '11110001: 0 in Main Store, stock only in Scrap Store -> not offered' });
  // Black/S 11110005 (stock in Main Store) still offered
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]]//div[@col-id="BarCode" and contains(.,"11110005")]', { note: 'Black/S 11110005 (stock in Main Store) still offered' });
  // other variants with Main Store stock still offered
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Red"]]//div[@col-id="BarCode"]', { note: 'other variants with Main Store stock still offered' });
  await app.screenshot('TC_GARM_056');
  await app.cleanup(async () => {
    // Close any open popup
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close the bill without saving
    await app.clickText('Close', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Clean-up: Store Transfer List
    await app.openScreen('stock_transfer');
    await app.waitText('Store Transfer List');
    await app.sleep(2);
    // Open our transfer
    await app.dblclick('xpath=//div[@role="row"][.//div[@col-id="invoiceno" and normalize-space()="{ctx.st}"]]//div[@col-id="invoiceno"]');
    await app.sleep(3);
    // Our transfer is open
    await app.assertVisible('xpath=//input[@formcontrolname="entryNo" and @value="{ctx.st}"] | //div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]');
    // Delete
    await app.click('xpath=//button[contains(normalize-space(.),"Delete")]');
    await app.waitText('Are you sure you want to delete Store transfer?');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
    await app.waitText('Store Transfer List');
    // Transfer deleted (stock back in Main Store)
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="invoiceno" and normalize-space()="{ctx.st}"]]', { note: 'Transfer deleted (stock back in Main Store)' });
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
