// TC_CPUR_203: Item Ledger lists every stock movement of an item with running closing
// Source YAML: test-cases/trades/common_purchase_stock.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:all, reports, stock, e2e
// Preconditions:
//   - Data: QA_ item opening 10; purchase 20; purchase return 2; stock receive 5; stock issue 3; store transfer 4 Main -> Store-A; physical stock actual 25 in Main Store; sale 6
//   - Manual steps: Report -> Inventory Report -> Item Ledger -> the item -> date range covering all
//   - KB: careportal:309530#0, careportal:299648#1, registry menu 878899839 Item Ledger /item-master/report/itemledger
// Expected:
//   - Each document appears once with its in / out quantity; closing = opening + ins - outs and equals current stock
//   - Store transfer does not change the item total; it shows as out of Main Store and in to Store-A
// Destructive: yes
// Sources:
//   - test-scripts/tests/sales/TC_SALE_082.spec.ts, TC_SALE_062.spec.ts, TC_SALE_072.spec.ts (Item list -> F4 -> Item Register col-ids, passed)
//   - registry menu 878899839 Item Ledger /item-master/report/itemledger; careportal:309530#0
// Notes:
//   - The eight documents of the case (incl. a Main -> Store-A transfer and physical stock) are not created; the register rule
//   - (closing = opening + ins - outs = current stock) is checked on QA_Item_GST5 with run-time figures. The store-transfer bullet is not covered.
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Item Ledger lists every stock movement with running closing → in QA GST Chemist → Item list stock of QA_Item_GST5 → F4 Item Register → opening + total inward - total outward = last closing = current stock', { tag: ['@TC_CPUR_203', '@p1', '@reports'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_203', createsData: false });
  // Amount text -> number ("1,020.50 Dr" -> 1020.5; empty cell = 0, as the reports leave zero cells empty)
  const num = (s: string): number => {
    const m = String(s ?? '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : 0;
  };
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Item list (Alt+I), narrowed to QA_Item_GST5
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.fill('input#searchItems', 'QA_Item_GST5');
  await app.sleep(3);
  // Item list stock (col-id multiunitdetails, as TC_SALE_082)
  const stock = await app.readValue('xpath=//div[@role="row" and @row-index][.//div[@col-id="Product" and normalize-space()="QA_Item_GST5"]]//div[@col-id="multiunitdetails"]', 'stock');
  await app.click('xpath=//div[@role="row" and @row-index][.//div[@col-id="Product" and normalize-space()="QA_Item_GST5"]]//div[@col-id="Product"]');
  await app.sleep(1);
  // F4: Item Register / Batch List
  await app.press('F4');
  await app.waitText('Batch List');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Item Register"]', { insideModal: true });
  // Item register "Stock Summary : <item>": Opening row, one row per document (InwardQty / OutwardQty), running closing, Grand row
  await app.waitText('Stock Summary : QA_Item_GST5');
  await app.sleep(4);
  const opening = await app.readValue('xpath=(//div[@row-index][.//div[@col-id="Particular" and contains(.,"Opening")]]//div[@col-id="closing"])[1]', 'opening');
  // Grand total of the in / out columns (col-id OutwardQty and the Grand row seen in TC_SALE_072; InwardQty by symmetry)
  const inward = await app.readValue('xpath=(//div[@row-index][.//div[@col-id="Date" and contains(.,"Grand")]]//div[@col-id="InwardQty"])[1]', 'inward');
  const outward = await app.readValue('xpath=(//div[@row-index][.//div[@col-id="Date" and contains(.,"Grand")]]//div[@col-id="OutwardQty"])[1]', 'outward');
  // Closing after the last entry (as TC_SALE_082)
  const closing = await app.readValue('xpath=(//div[@role="row" and @row-index]//div[@col-id="closing" and normalize-space()!=""])[last()]', 'closing');
  await app.assertSame(String(num(opening) + num(inward) - num(outward)), String(num(closing)), { note: 'opening + ins - outs = closing' });
  await app.assertSame(String(num(closing)), String(num(stock)), { note: 'closing = current stock' });
  await app.screenshot('TC_CPUR_203');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
