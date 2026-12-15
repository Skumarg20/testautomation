// TC_GRBI_043: Item Detail window after item selection; Enter goes to Qty when M.R.P is filled, else to M.R.P
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, keyboard, mrp, passed
// Preconditions:
//   - Data: item A with M.R.P 50.00; item B with M.R.P 0
//   - Manual steps: Sale > Bill -> Product -> Space -> pick item A -> Enter in Item Detail window; repeat for item B
//   - KB: Sale_Bill_1.0.0.xls#3 Conditions (Product: Item Detail window M.R.P, Closing Qty, Unit, Scheme, Rate-A; Enter -> Qty if M.R.P filled else M.R.P; Up arrow on unfilled row -> previous row)
// Expected:
//   - Item A: cursor lands on Qty; Item B: cursor lands on M.R.P
//   - Up arrow from the next blank row returns to the previous filled row
// Destructive: yes
// spec-hash: 33c202f0d30363b2
import { test, expect } from '../../lib/fixtures';

test('Item Detail window after item selection; Enter goes to Qty when M.R.P is filled… → in QA Grocery → save → Item A: cursor lands on Qty; Item B: cursor lands on M.R.P', { tag: ['@TC_GRBI_043', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_043', verifiedOn: '2026-11-19', createsData: true });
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
  // Save item
  await app.press('F10');
  await app.waitText('Do you want to add item Opening');
  // No opening stock
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  // Leave the next blank Create Item form
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Item list
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(3);
  // Item saved
  await app.assertText('{ctx.item}');
  await app.clickText('{ctx.item}');
  await app.sleep(1);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(6);
  // First product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  await app.press('Q');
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
  await app.sleep(2);
  // Item A: QA_Item_GST12, M.R.P 120 with stock
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]', { note: 'Item A: QA_Item_GST12, M.R.P 120 with stock' });
  await app.press('Enter');
  // Item Detail window (M.R.P, Closing Qty, Unit, Scheme, Billing M.R.P)
  await app.waitText('Closing Qty.');
  await app.assertText('Billing M.R.P');
  await app.sleep(1);
  await app.screenshot('TC_GRBI_043_detail');
  // Enter in the Item Detail window
  await app.press('Enter');
  await app.sleep(2);
  // Item A (M.R.P filled): cursor lands on Qty
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  await app.press('Control+a');
  await app.press('1');
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Next line
  await app.assertVisible('#txt-itemLinkID-1');
  // Item B: type its name
  await app.press('Q');
  await app.waitText('Select Item');
  await app.sleep(1);
  // New item with M.R.P 0, no stock
  await app.fill('input#searchItems', '{ctx.item}', { insideModal: true, note: 'New item with M.R.P 0, no stock' });
  await app.sleep(2.5);
  // Take item B
  await app.press('Enter');
  await app.sleep(3);
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Closing Qty.")]');
  // Item B (no M.R.P): cursor lands on M.R.P
  await app.assertVisible('#txt-batchLinkID-1:focus');
  await app.screenshot('TC_GRBI_043');
  // Esc Close the empty bill
  await app.press('Escape');
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Again Esc if a Select Store popup came first
  await app.press('Escape', { note: 'Again Esc if a Select Store popup came first' });
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
});
