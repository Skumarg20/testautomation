// TC_CHEM_173: Order to bill: batches allocated FIFO and stock held when the order is loaded
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Data: QA_BATCH_ITEM batches QA_B_A (stock 6, older) and QA_B_B (stock 10); order QA_SO_1 qty 10
//   - Manual steps: Sale > Bill -> QA_PARTY -> load QA_SO_1 -> Save
//   - KB: 10-document-conversion-and-bill-adjustment.md F15 ('loading order/challan details inserts SaleHoldStock rows at selection time ... after FIFO allocation'; orders are not stock documents); SaleChalanBill.getBatchForPendingOrderInFIFOStyle
// Expected:
//   - Bill rows: QA_B_A qty 6 and QA_B_B qty 4; after save stock QA_B_A 0, QA_B_B 6; order QA_SO_1 no longer pending
// Sources: 10-document-conversion F15 (from the case); TC_CSAL_092 (pending orders), TC_053
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Order to bill FIFO → QA Pharma Distribution → order QA_SO_1 qty 10 → sale bill loads the order → batches QA_B_A 6 + QA_B_B 4 → save → batch stock 0 / 6 and order no longer pending', { tag: ['@TC_CHEM_173', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'Batches QA_B_A (stock 6, older) / QA_B_B (stock 10) of QA_BATCH_ITEM and order QA_SO_1 do not exist; the existing batches (QA_B_OK, QA_B_3M, QA_B_NE, QA_B_EXP) have unknown stock, so the FIFO split cannot be predicted; per-batch stock column not recorded');
  app.meta({ id: 'TC_CHEM_173', createsData: false });
  // Open the QA test company QA Pharma Distribution (the library puts it back to its baseline first)
  await app.useCompany('QA Pharma Distribution');
  // Control Room: Load Pending Orders = Automatic for this test (the party's pending order loads into the bill; put back after it)
  await app.ensureSetting('Load Pending Orders = Automatic');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Alt+n: new document
  await app.press('Alt+n');
  await app.waitText('Party Name');
  // Date -> party list
  await app.press('Enter');
  // Select Series (if asked): Default
  await app.dblclick('xpath=//ngb-modal-window//div[@role="row"][.//div[normalize-space()="Default"]]//div[@col-id][1]', { optional: true, insideModal: true, note: 'Select Series (if asked): Default' });
  // Party Name (only when the party list did not open by itself)
  await app.click('xpath=//input[@formcontrolname="ledgerName"][not(//ngb-modal-window)]', { optional: true });
  await app.press('Enter', { target: 'xpath=//input[@formcontrolname="ledgerName"][not(//ngb-modal-window)]', optional: true, note: 'Enter opens the party list' });
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(3);
  // Not established (see the fixme reason):
  //   Pending Orders window: tick QA_SO_1, Save (TC_CSAL_092)
  //   bill rows QA_B_A qty 6 and QA_B_B qty 4
  //   save; stock QA_B_A 0, QA_B_B 6; QA_SO_1 not offered again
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
