// TC_CHEM_213: Regression MB-33049: batch window does not list the same batch twice   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW item per run (QA_MERGE_ITEM_<time>, so the batch stock is exactly the two
// purchases) bought twice in batch QA_B_SAME (expiry 12/2028, rate 50, MRP 80 - lib/testData.buyBatch), 5 + 5 pcs. The
// two purchases are made from two suppliers (QA_Supplier, QA_Supplier_Reg) because buyBatch numbers the supplier bill
// QA-DATA-<batch> and one supplier cannot have that bill number twice.
// QUESTION: buyBatch types the batch name as a NEW batch; the second purchase of an existing batch name was never seen
// live (the app may pick the existing batch, or ask) - TODO live.
// Settings: Control Room 'Merge Batch Required?' = Yes (put back after the test by the fixture).
// Destructive: two purchase bills and one item are created in QA Chemist (kept as QA data); no sale is saved.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';
import * as id from '../../lib/invoiceDesign';

const CO = 'QA Chemist';
const BATCH = 'QA_B_SAME';

test('Regression MB-33049: batch window does not list the same batch twice → QA Chemist, Merge Batch Required = Yes → new item bought 5 + 5 in batch QA_B_SAME → Sale Bill, item → batch window: QA_B_SAME once, stock 10',
  { tag: ['@TC_CHEM_213', '@p2', '@sales', '@batch'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_213', createsData: true });
  const item = os.freshName('QA_MERGE_ITEM');

  await app.useCompany(CO);
  await app.ensureSetting('Merge Batch Required? = Yes');
  await td.ensureItem(app, item);
  await td.buyBatch(app, { item, batch: BATCH, mmyy: '1228', qty: 5, supplier: 'QA_Supplier' });
  await td.buyBatch(app, { item, batch: BATCH, mmyy: '1228', qty: 5, supplier: 'QA_Supplier_Reg' });
  await os.home(app);

  try {
    await test.step('1. Open Sale > Bill and press F2 (or click Create): a new Sale Bill tab opens with Party Name = Cash Account', async () => {
      await app.openScreen('sale_bill', { note: 'Sale > Bill > Create (F2)' });
      await app.click('xpath=//input[contains(@class,"mydate")]', { note: 'Bill Date (closes Set Transaction Preferences)' });
      await app.press('Enter');
      await app.sleep(2);
      await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account', { note: 'Party Name = Cash Account' });
    });

    await test.step('2. Product Enter, pick QA_MERGE_ITEM', async () => {
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell of line 1' });
      await app.press('Enter', { target: '#txt-itemLinkID-0', unlessText: 'Total no of items', note: 'Product Enter: Select Item' });
      await app.waitText('Total no of items');
      await app.sleep(1.5);
      await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
      await app.sleep(2);
      await app.press('Enter', { target: 'input#searchItems', note: `Take ${item}` });
      await app.waitText('Closing Qty.', { note: 'Batch window' });
      await app.sleep(1.5);
    });

    await test.step('3. Look at the batch window rows', async () => {
      await app.screenshot('TC_CHEM_213_batch_window');
      if (app.failed) return;
      const rows = (await app.page.evaluate((batch) => {
        const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop();
        if (!m) return [];
        // the stock column is found by its header ('Closing Qty.')
        const head = [...m.querySelectorAll('.ag-header-cell[col-id]')].find((h) => /closing\s*qty/i.test((h as HTMLElement).innerText || ''));
        const qid = head?.getAttribute('col-id') || '';
        const out: { batch: string; qty: string }[] = [];
        const seen = new Set<string>();
        m.querySelectorAll('[role=row][row-index]').forEach((r) => {
          const b = ((r.querySelector('[col-id="batchName"]') as HTMLElement | null)?.innerText || '').trim();
          const k = r.getAttribute('row-index') || '';
          if (b !== batch || seen.has(k)) return;
          seen.add(k);
          out.push({ batch: b, qty: ((qid && (r.querySelector(`[col-id="${qid}"]`) as HTMLElement | null)?.innerText) || '').trim() });
        });
        return out;
      }, BATCH)) as { batch: string; qty: string }[];
      await app.note(`Batch window rows of ${BATCH}: ${JSON.stringify(rows)}`);
      expect(rows.length, `No duplicate row for the same batch: ${BATCH} appears once`).toBe(1);
      expect(os.num(rows[0]?.qty), `${BATCH} has stock 10 (5 + 5)`).toBe(10);
    });
  } finally {
    await app.cleanup(async () => {
      await test.step('4. Press Esc to close the bill and answer No / Discard so nothing is saved', async () => {
        await id.leaveSaleBill(app);
        await os.home(app);
      });
    });
  }
});
