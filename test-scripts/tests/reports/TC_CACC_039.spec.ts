// TC_CACC_039: Stock Summary closing qty of an item equals opening + inward - outward
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:all, reports, inventory, calculation
// Preconditions:
//   - Data: QA_ item with opening 10; purchase 5; sale 3 in the period
//   - Manual steps: Inventory Report > Stock Summary for the period
//   - KB: careportal:299648 (item summary), jira:MBC-6206 (check all types of batch wise stock summary report)
// Expected:
//   - Closing stock of the item = 12; Enter on the item opens its item summary
// Destructive: yes
// Sources:
//   - test-scripts/tests/sales/TC_SALE_082.spec.ts, TC_SALE_062.spec.ts, TC_SALE_072.spec.ts (Item list -> F4 -> Item Register col-ids, passed)
//   - backend/knowledge/inventory.yaml (item register)
// Notes:
//   - The case's own data (opening 10, purchase 5, sale 3 -> 12) is not created: the same rule is checked on QA_Item_GST12 with the
//   - figures read at run time (other tests keep moving its stock). The item register is the item-level Stock Summary ('Stock Summary : <item>').
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Stock Summary closing qty of an item equals opening + inward - outward → in QA GST Chemist → Item list stock of QA_Item_GST12 → F4 Item Register → read Opening, Grand inward and outward and the last closing → closing = opening + inward - outward = item list stock', { tag: ['@TC_CACC_039', '@p1', '@reports'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_039', createsData: false });
  // Amount text -> number ("1,020.50 Dr" -> 1020.5; empty cell = 0, as the reports leave zero cells empty)
  const num = (s: string): number => {
    const m = String(s ?? '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : 0;
  };
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Item list (Alt+I), narrowed to QA_Item_GST12
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.fill('input#searchItems', 'QA_Item_GST12');
  await app.sleep(3);
  // Item list stock (col-id multiunitdetails, as TC_SALE_082)
  const stock = await app.readValue('xpath=//div[@role="row" and @row-index][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="multiunitdetails"]', 'stock');
  await app.click('xpath=//div[@role="row" and @row-index][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="Product"]');
  await app.sleep(1);
  // F4: Item Register / Batch List
  await app.press('F4');
  await app.waitText('Batch List');
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Item Register"]', { insideModal: true });
  // Item register "Stock Summary : <item>": Opening row, one row per document (InwardQty / OutwardQty), running closing, Grand row
  await app.waitText('Stock Summary : QA_Item_GST12');
  await app.sleep(4);
  const opening = await app.readValue('xpath=(//div[@row-index][.//div[@col-id="Particular" and contains(.,"Opening")]]//div[@col-id="closing"])[1]', 'opening');
  // Grand total of the in / out columns (col-id OutwardQty and the Grand row seen in TC_SALE_072; InwardQty by symmetry)
  const inward = await app.readValue('xpath=(//div[@row-index][.//div[@col-id="Date" and contains(.,"Grand")]]//div[@col-id="InwardQty"])[1]', 'inward');
  const outward = await app.readValue('xpath=(//div[@row-index][.//div[@col-id="Date" and contains(.,"Grand")]]//div[@col-id="OutwardQty"])[1]', 'outward');
  // Closing after the last entry (as TC_SALE_082)
  const closing = await app.readValue('xpath=(//div[@role="row" and @row-index]//div[@col-id="closing" and normalize-space()!=""])[last()]', 'closing');
  // closing = opening + inward - outward
  await app.assertSame(String(num(opening) + num(inward) - num(outward)), String(num(closing)), { note: 'Item register: opening + inward - outward = closing' });
  // and it is the item's current stock
  await app.assertSame(String(num(closing)), String(num(stock)), { note: 'Item register closing = Item list stock' });
  await app.screenshot('TC_CACC_039');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
