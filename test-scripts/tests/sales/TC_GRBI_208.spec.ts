// TC_GRBI_208: POS bill save reduces stock and appears in the Sale bill list with the same invoice value
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Control Room > POS? = Yes
//   - Data: a grocery item with stock 20 (loose unit kg allowed)
//   - Manual steps: POS -> add the item Qty 3 -> Save -> pay cash -> open Sale > Bill list (Alt+M) and the item's stock
//   - KB: pos-counter-sale.md section 4 (POST BillSales/Save with the bill model; stock and ledger posting as bill-save-flow.md)
// Expected:
//   - The bill is listed in the sale bill list with the POS invoice value
//   - Item stock goes from 20 to 17
// Sources: pos-counter-sale.md (from the case); TC_GRBI_185/205 (POS, not run), TC_CSAL_066 (cash tender message in Sale Bill, passed), TC_CSAL_144
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('POS bill reduces stock → item stock 20 → Qty 3 → save, pay cash → listed in the Sale bill list with the POS value, stock 17', { tag: ['@TC_GRBI_208', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'POS? = No in every QA company and it is one-way (the library never turns it on, the test would be skipped); the POS grid, Disc./rate cells and Mode of Payment rows were never recorded (siblings TC_GRBI_185/205 are not-run AI scripts)');
  app.meta({ id: 'TC_GRBI_208', createsData: false });
  // Open the QA test company QA Grocery (the library puts it back to its baseline first)
  await app.useCompany('QA Grocery');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Item list: stock of QA_Item_GST12
  await app.press('Alt+i');
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_GST12');
  await app.sleep(3);
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space(.)="QA_Item_GST12"]]//div[@col-id="Opening"]', 's0', { note: 'Stock of QA_Item_GST12' });
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.openScreen('sale_pos');
  await app.waitText('POS');
  await app.clickText('QA_Item_GST12', { note: 'Pick QA_Item_GST12 from the item list on the right' });
  // Save opens Mode of Payment
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Not established (see the fixme reason):
  //   item stock 20 → Qty 3 → save, pay cash → listed in the Sale bill list with the POS value, stock 17
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Escape', { optional: true });
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
