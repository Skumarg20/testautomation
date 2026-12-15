// TC_CHEM_187: Batch-Wise Stock report (/report/stocksummary/sm-batchwise) shows stock per batch with expiry
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:chemist, trade:pharma, batch, reports
// Preconditions:
//   - Data: QA_BATCH_ITEM batches QA_B_A 6, QA_B_B 7
//   - Manual steps: Report > Inventory Report > Stock Report > Batch-Wise Stock
//   - KB: menu-master/linkid-reference.md (142659308 'Batch-Wise Stock' /report/stocksummary/sm-batchwise, Inventory Report > Stock Report)
// Expected:
//   - One row per batch with its stock (6 and 7) and expiry; total 13 equals the item stock in the stock summary
// Sources:
//   - menu-master/linkid-reference.md (142659308 'Batch-Wise Stock' /report/stocksummary/sm-batchwise)
//   - test-scripts/tests/sales/TC_SALE_082.spec.ts (Item list -> F4 -> Batch List, col-ids batchName / multiunitdetails, passed)
//   - test-scripts/tests/sales/TC_CHEM_044.spec.ts (QA_BATCH_ITEM batches QA_B_A / QA_B_B in QA Pharma Distribution)
// Notes:
//   - Batch stock moves with other tests (6 and 7 hold only right after TC_CHEM_044), so each batch's stock is read from the Batch List
//   - and the report row must show the same quantity. The report's column ids are not known: the row text is checked.
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Batch-Wise Stock report shows stock per batch with expiry → in QA Pharma Distribution → Item list QA_BATCH_ITEM → F4 Batch List, read QA_B_A and QA_B_B stock → open /report/stocksummary/sm-batchwise → one row per batch with the same stock and an expiry', { tag: ['@TC_CHEM_187', '@p1', '@reports'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_187', createsData: false });
  await app.useCompany('QA Pharma Distribution');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.fill('input#searchItems', 'QA_BATCH_ITEM');
  await app.sleep(3);
  await app.click('xpath=//div[@role="row" and @row-index][.//div[@col-id="Product" and normalize-space()="QA_BATCH_ITEM"]]//div[@col-id="Product"]');
  await app.sleep(1);
  await app.press('F4');
  await app.waitText('Batch List');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Batch List"]', { insideModal: true });
  await app.waitText('Select Batch');
  await app.sleep(3);
  const a = await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_A"]]//div[@col-id="multiunitdetails"]', 'qa_b_a');
  const b = await app.readValue('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="batchName" and normalize-space()="QA_B_B"]]//div[@col-id="multiunitdetails"]', 'qa_b_b');
  await app.press('Escape');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.goto('/report/stocksummary/sm-batchwise');
  await app.waitText('Batch');
  await app.sleep(4);
  // One row per batch; the row shows the batch's stock and an expiry (MM-YYYY or a date)
  for (const [batch, qty] of [['QA_B_A', a], ['QA_B_B', b]] as const) {
    const row = await app.readValue(`xpath=(//div[@role="row"][.//div[@role="gridcell"][normalize-space()="${batch}"]])[1]`, `row_${batch}`);
    const n = String(parseFloat(String(qty).replace(/,/g, '')));
    expect(row, `${batch} row shows stock ${n}`).toMatch(new RegExp(`(^|\\s)${n.replace('.', '\\.')}(\\.0+)?(\\s|$)`));
    expect(row, `${batch} row shows an expiry`).toMatch(/\d{2}[-/]\d{2,4}/);
  }
  await app.screenshot('TC_CHEM_187');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
