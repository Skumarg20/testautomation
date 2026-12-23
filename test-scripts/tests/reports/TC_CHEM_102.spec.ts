// TC_CHEM_102: Near Expired Stock report (/report/stocksummary/sm-nearexpstock) follows Near Expiry Days
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (written by hand from the case; this spec is the source, edit it here)
// Module: reports   Priority: p1   Category: CORE
// Tags: trade:chemist, trade:pharma, expiry, reports
// Preconditions:
//   - Settings: Near Expiry Days (CR 186) = 90
//   - Data: batches expiring in 30, 89, 120 days and one already expired
//   - Manual steps: Report > Stock Summary > Near Expired Stock
//   - KB: registry:menu:142659305; registry:setting:186 (backend use in margerpdal/Reports/Report.cs and Dashboard.cs)
// Expected:
//   - 30 and 89 day batches listed; 120 day batch and expired batch not listed
// Sources:
//   - registry menu 142659305 /report/stocksummary/sm-nearexpstock; backend/knowledge/trades.yaml (near expiry: billDate + days(186, default 90) >= expiry); backend/knowledge/inventory.yaml (title 'Stock Summary : Near Expiry ')
//   - test-scripts/tests/sales/TC_053.spec.ts (QA_B_NE expiry 12-2026, QA_B_EXP 10-2026)
// Notes:
//   - Near Expiry Days (CR 186) is not in backend/knowledge/control_room.yaml, so it cannot be declared with ensureSetting; the QA baseline is the default 90.
//   - The 30 / 89 / 120 day batches of the case do not exist; QA_B_NE (12-2026, inside 90 days) and QA_B_EXP (already expired) are used.
//   Not run against the app yet (written 2026-12-11).
import { test, expect } from '../../lib/fixtures';

test('Near Expired Stock report follows Near Expiry Days → in QA Pharma Distribution → open /report/stocksummary/sm-nearexpstock → QA_B_NE (expires 12-2026, inside 90 days) listed → expired QA_B_EXP not listed', { tag: ['@TC_CHEM_102', '@p1', '@reports'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_102', createsData: false });
  await app.useCompany('QA Pharma Distribution');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.goto('/report/stocksummary/sm-nearexpstock');
  await app.waitText('Near Expiry');
  await app.sleep(4);
  await app.assertVisible('xpath=//div[@role="gridcell"][normalize-space()="QA_B_NE"]', { note: 'QA_B_NE listed' });
  await app.assertNotVisible('xpath=//div[@role="gridcell"][normalize-space()="QA_B_EXP"]');
  await app.screenshot('TC_CHEM_102');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
