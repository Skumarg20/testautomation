// TC_GARM_099: Stock transfer of a parameter item moves each variant's barcode qty (MBC-13998)
// Source YAML: test-cases/trades/trade_garment.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: inventory   Priority: p1   Category: CORE
// Tags: trade:garment, inventory, stock, regression, hand-written, not-run-yet
// Preconditions:
//   - Data: Main Store QA_Shirt S/Black 3 (barcode B1), M/Red 2 (barcode B2); store QA_Store2
//   - Manual steps: Stock > Stock Transfer -> from Main Store to QA_Store2 -> QA_Shirt S/Black 1, M/Red 2 -> Save -> Stock Summary Parameter wise per store
//   - KB: jira:MBC-13998 (barcode-wise qty not reflecting in stock transfer in garments setup - HOLD, Highest); physical-stock-and-stock-transfer.md 8.2 (save posts header + details + units + parameters; parameter stock moved)
//   - Data (QA Garment setup 2026-11-19, as in TC_GARM_056): QA_Shirt variants 11110005 Black/S and 11110006 Red/M with Main Store stock; second store Scrap Store (no 'Store-A' / 'QA_Store2' exists; TC_GARM_091 uses Scrap Store too)
//   - Only the Main Store side is read: a store-wise balance for the To Store is not recorded (a bill always uses Main Store); the transfer is deleted at the end
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment)
// Expected:
//   - Main Store S/Black 2, M/Red 0; QA_Store2 S/Black 1, M/Red 2 with the same barcodes
// Sources: TC_GARM_056 (passed: variant balances in the bill, Stock Transfer barcode + variant qty, save message, delete), TC_GARM_091; jira:MBC-13998
import { test, expect } from '../../lib/fixtures';

test('Stock transfer of a parameter item (MBC-13998) → QA Garment → read Main Store balances of QA_Shirt 11110005 Black/S and 11110006 Red/M → Stock Transfer to Scrap Store: 11110005 qty 1, 11110006 qty 2 → save → Main Store balances fell by 1 and 2', { tag: ['@TC_GARM_099', '@p1', '@inventory'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_099', createsData: true });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  await app.press('Alt+h');
  // Sale > Bill > + (new bill; bill store Main Store)
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.press('Enter');
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Shirt', { insideModal: true });
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Shirt"]');
  await app.press('Enter', { note: 'Enter on QA_Shirt opens its variant list' });
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  // 11110005 balance in Main Store
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="BarCode" and contains(.,"11110005")]]//div[@col-id="balanceQty"]', 's0');
  // 11110006 balance in Main Store
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="BarCode" and contains(.,"11110006")]]//div[@col-id="balanceQty"]', 'r0');
  // Close the variant list and leave the bill unsaved
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.clickText('Close', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Stock > Stock Transfer (list)
  await app.openScreen('stock_transfer');
  await app.waitText('Store Transfer List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create/F2: new Stock Transfer' });
  await app.waitText('Stock Type');
  await app.sleep(2);
  await app.select('#fromStore', 'Main Store');
  await app.select('#toStore', 'Scrap Store');
  await app.press('Enter', { target: 'xpath=//select[starts-with(@id,"stockType")]', note: 'Enter from Stock Type (Manual) to the grid' });
  await app.sleep(1.5);
  await app.fill('#txt-tmp_barcode-0', '11110005');
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"][.//div[@col-id="BarCode" and contains(.,"11110005")]]');
  await app.dblclick('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id="qty"]');
  await app.sleep(1);
  await app.fill('#txt-qty-0', '1', { insideModal: true, note: 'Qty 1 of 11110005' });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('F10', { note: 'F10 commits the variant window' });
  await app.sleep(2);
  // Line 2: Barcode cell
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="tmp_barcode"]');
  await app.sleep(1);
  await app.fill('#txt-tmp_barcode-1', '11110006');
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"][.//div[@col-id="BarCode" and contains(.,"11110006")]]');
  await app.dblclick('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id="qty"]');
  await app.sleep(1);
  await app.fill('#txt-qty-0', '2', { insideModal: true, note: 'Qty 2 of 11110006' });
  await app.press('Enter');
  await app.sleep(1);
  await app.press('F10', { note: 'F10 commits the variant window' });
  await app.sleep(2);
  await app.readValue('[formcontrolname="entryNo"]', 'st');
  await app.press('F10');
  await app.waitText('Store Transferred Successfully');
  await app.sleep(2);
  await app.clickText('Close');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Sale > Bill > + (new bill; bill store Main Store)
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.press('Enter');
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Shirt', { insideModal: true });
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Shirt"]');
  await app.press('Enter', { note: 'Enter on QA_Shirt opens its variant list' });
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  // 11110005 balance in Main Store
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="BarCode" and contains(.,"11110005")]]//div[@col-id="balanceQty"]', 's1');
  // 11110006 balance in Main Store
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="BarCode" and contains(.,"11110006")]]//div[@col-id="balanceQty"]', 'r1');
  // Close the variant list and leave the bill unsaved
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.clickText('Close', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Black/S fell by 1, Red/M by 2 (each barcode's own qty moved)
  await app.assertSame('{ctx.s0} - 1', '{ctx.s1}');
  await app.assertSame('{ctx.r0} - 2', '{ctx.r1}');
  await app.screenshot('TC_GARM_099');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.clickText('Close', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    // Clean-up: delete our transfer (stock back in Main Store)
    await app.openScreen('stock_transfer');
    await app.waitText('Store Transfer List');
    await app.dblclick('xpath=//div[@role="row"][.//div[@col-id="invoiceno" and normalize-space()="{ctx.st}"]]//div[@col-id="invoiceno"]');
    await app.click('xpath=//button[contains(normalize-space(.),"Delete")]');
    await app.waitText('Are you sure you want to delete Store transfer?');
    await app.click('#btnYes', { insideModal: true });
    await app.waitText('Store Transfer List');
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="invoiceno" and normalize-space()="{ctx.st}"]]');
    await app.press('Alt+h');
  });
});
