// TC_CHEM_101: Expired Stock report (/report/stocksummary/sm-expirestock) lists only expired batches
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:chemist, trade:pharma, expiry, reports
// Preconditions:
//   - Data: QA_BATCH_ITEM batches QA_B_EXP (expired, stock 3), QA_B_NE, QA_B_OK
//   - Manual steps: Report > Stock Summary > Expired Stock
//   - KB: registry:menu:142659304 'Expired Stock' /report/stocksummary/sm-expirestock
// Expected:
//   - QA_B_EXP listed with stock 3; QA_B_NE and QA_B_OK not listed
// Sources:
//   - registry menu 142659304 'Expired Stock' /report/stocksummary/sm-expirestock
//   - test-scripts/tests/sales/TC_053.spec.ts, TC_CHEM_052.spec.ts (QA_BATCH_ITEM batches in QA Pharma Distribution: QA_B_EXP expiry 10-2026, QA_B_NE 12-2026)
// Notes:
//   - The QA_B_EXP stock moves as other tests sell from it, so its quantity is not fixed here.
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Expired Stock report lists only expired batches → in QA Pharma Distribution → open /report/stocksummary/sm-expirestock → QA_B_EXP (expired 10-2026) listed → QA_B_NE and QA_B_OK not listed', { tag: ['@TC_CHEM_101', '@p1', '@reports'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_101', createsData: false });
  await app.useCompany('QA Pharma Distribution');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.goto('/report/stocksummary/sm-expirestock');
  await app.waitText('Stock Summary');
  await app.sleep(4);
  await app.assertVisible('xpath=//div[@role="gridcell"][normalize-space()="QA_B_EXP"]', { note: 'Expired batch QA_B_EXP listed' });
  await app.assertNotVisible('xpath=//div[@role="gridcell"][normalize-space()="QA_B_NE"]');
  await app.assertNotVisible('xpath=//div[@role="gridcell"][normalize-space()="QA_B_OK"]');
  await app.screenshot('TC_CHEM_101');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
