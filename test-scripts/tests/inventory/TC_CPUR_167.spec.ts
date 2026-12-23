// TC_CPUR_167: Re-saving an edited store transfer does not double the moved stock
// Source YAML: test-cases/trades/common_purchase_stock.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: inventory   Priority: p1   Category: CORE
// Tags: trade:all, transfer, edit, regression, hand-written, not-run-yet
// Preconditions:
//   - Data: store transfer of qty 5 Main -> Store-A
//   - Manual steps: open the transfer -> Save again without change; then change qty to 6 -> Save
//   - KB: support:cluster:stock:stock_adjust:1 (after save and re-save stock showed double and triple)
//   - Data (QA Garment setup 2026-11-19, as in TC_GARM_056): QA_Shirt variants 11110005 Black/S and 11110006 Red/M with Main Store stock; second store Scrap Store (no 'Store-A' / 'QA_Store2' exists; TC_GARM_091 uses Scrap Store too)
//   - Only the Main Store side is read: a store-wise balance for the To Store is not recorded (a bill always uses Main Store); the transfer is deleted at the end
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment)
//   - The second half of the case (change qty to 6 -> Main Store before - 6) is not written: re-opening the variant window of a saved transfer line is not recorded
// Expected:
//   - After the plain re-save Store-A still has 5; after the edit Store-A has 6 and Main Store has 14
// Sources: TC_GARM_056 (passed: variant balances in the bill, Stock Transfer barcode + variant qty, save message, delete), TC_GARM_091; support:cluster:stock:stock_adjust:1
import { test, expect } from '../../lib/fixtures';

test('Re-saving a store transfer does not double it → QA Garment → transfer QA_Shirt 11110005 qty 5 Main Store → Scrap Store → open it from Store Transfer List → save again unchanged → Main Store balance still before - 5', { tag: ['@TC_CPUR_167', '@p1', '@inventory'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_167', createsData: true });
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
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="BarCode" and contains(.,"11110005")]]//div[@col-id="balanceQty"]', 'b0');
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
  await app.fill('#txt-qty-0', '5', { insideModal: true, note: 'Qty 5 of 11110005' });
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
  // Open our transfer and save it again without a change
  await app.openScreen('stock_transfer');
  await app.waitText('Store Transfer List');
  await app.sleep(2);
  await app.dblclick('xpath=//div[@role="row"][.//div[@col-id="invoiceno" and normalize-space()="{ctx.st}"]]//div[@col-id="invoiceno"]');
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]');
  await app.press('F10');
  await app.waitText('Successfully');
  await app.sleep(2);
  await app.clickText('Close', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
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
  await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="BarCode" and contains(.,"11110005")]]//div[@col-id="balanceQty"]', 'b1');
  // Close the variant list and leave the bill unsaved
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.clickText('Close', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Still moved once: before - 5 (not - 10)
  await app.assertSame('{ctx.b0} - 5', '{ctx.b1}');
  await app.screenshot('TC_CPUR_167');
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
