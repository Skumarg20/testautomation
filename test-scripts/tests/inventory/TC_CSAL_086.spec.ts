// TC_CSAL_086: Saving a Sale Order does not change stock
// Source YAML: test-cases/trades/common_sale.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: inventory   Priority: p1   Category: CORE
// Tags: trade:all, sale-order, stock, hand-written, not-run-yet
// Preconditions:
//   - Data: QA_Item1 stock 10
//   - Manual steps: Sale Order QA_Item1 qty 4 -> Save -> Item list / stock report
//   - KB: datatype-reference.md 9a (batchCreation skipped for Sale Order; FIFO stock update runs for every type except Sale Order)
//   - QA_Item_GST5 / QA_Party_Debtor replace QA_Item1 (as in TC_CSAL_084)
// Expected:
//   - QA_Item1 stock still 10
// Sources: TC_CSAL_084 (passed: Sale Order create, save, list, Close Order), TC_CPUR_154 (passed: item list stock column); datatype-reference.md 9a
import { test, expect } from '../../lib/fixtures';

test('Sale Order does not change stock → QA Mobile Trade, Sale Order = Yes → read QA_Item_GST5 stock → Sale > Order (+) QA_Party_Debtor, QA_Item_GST5 qty 4 → save → stock unchanged → close the order', { tag: ['@TC_CSAL_086', '@p1', '@inventory'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_086', createsData: true });
  await app.useCompany('QA Mobile Trade', { preconds: ['Sale Order = Yes'] });
  await app.ensureSetting('Sale Order = Yes');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Item list (Alt+I), narrowed to the item first
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.fill('input#searchItems', 'QA_Item_GST5');
  await app.sleep(3);
  // Stock of QA_Item_GST5 now
  await app.readValue('xpath=//div[@col-id="Opening"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Item_GST5"]]/@row-index]]', 'stk0', { note: 'Stock of QA_Item_GST5' });
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.sleep(2);
  await app.click('xpath=//a[.//*[local-name()="title" and text()="Purchase"]]');
  await app.sleep(1);
  await app.click('xpath=//a[.//*[local-name()="title" and text()="Sale"]]');
  await app.sleep(1);
  // Sale > Order (+)
  await app.click('xpath=//a[@title="Order" and starts-with(@id,"menu-2-")]/following-sibling::a[contains(@class,"addLInks")]');
  await app.waitText('Order No.');
  await app.sleep(3);
  await app.press('Escape', { note: 'Close the Select Party window that opens by itself' });
  await app.sleep(1);
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Space', { note: 'Spacebar in Party Name opens Select Party' });
  await app.waitText('Select Party');
  await app.waitText('QA_Party_Debtor');
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  await app.press('Enter', { note: 'Enter on the Product cell opens Select Item' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_GST5');
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_GST5"]', { insideModal: true, note: 'Pick QA_Item_GST5' });
  await app.sleep(2);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.press('4', { target: '#txt-quantity-0' });
  await app.assertValue('#txt-quantity-0', '4');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-free-0', optional: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  await app.readValue('xpath=//*[normalize-space(text())="Order No."]/following::input[1]', 'ord');
  await app.press('F10');
  await app.sleep(1.5);
  await app.press('F10');
  await app.waitText('Select Format');
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Escape');
  await app.sleep(1);
  await app.press('Escape');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Item list (Alt+I), narrowed to the item first
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.fill('input#searchItems', 'QA_Item_GST5');
  await app.sleep(3);
  // Stock of QA_Item_GST5 now
  await app.readValue('xpath=//div[@col-id="Opening"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Item_GST5"]]/@row-index]]', 'stk1', { note: 'Stock of QA_Item_GST5' });
  // Sale Order moved no stock
  await app.assertSame('{ctx.stk0}', '{ctx.stk1}');
  await app.screenshot('TC_CSAL_086');
  await app.cleanup(async () => {
    await app.goto('/dashboard');
    await app.waitText('Net Sale');
    await app.click('xpath=//a[.//*[local-name()="title" and text()="Purchase"]]');
    await app.click('xpath=//a[.//*[local-name()="title" and text()="Sale"]]');
    await app.click('xpath=//a[@title="Order" and starts-with(@id,"menu-2-")]');
    await app.waitText('Sale Order List');
    await app.sleep(3);
    // Close Order (so later bills of this party do not offer it as pending)
    await app.click('xpath=//div[@row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.ord}"]]//div[@col-id="1"]//button[@data-toggle="dropdown"]');
    await app.click('xpath=//div[@row-index and .//div[@col-id="entryNo" and normalize-space(.)="{ctx.ord}"]]//div[@col-id="1"]//a[contains(normalize-space(.),"Close Order")]');
    await app.waitText('Do you want to close the Order');
    await app.click('#btnYes', { insideModal: true });
  });
});
