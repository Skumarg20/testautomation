// TC_GARM_129: End to end: group -> item -> purchase matrix -> scan sale -> return -> stock report
// Source YAML: test-cases/trades/trade_garment.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Data: everything created with prefix QA_ in the allowed company; delete afterwards where possible
//   - Manual steps: TC_GARM_013 -> 028 -> 038 -> 044 -> 086 + save -> 094 -> 114
//   - KB: careportal:307766 (#2..#8), careportal:307767#1, 09-inventory-barcode-batch-serial.md 2.3
// Expected:
//   - Each step succeeds; final Stock Summary Parameter wise shows purchased - sold + returned per variant; party ledger and GST totals match the bills
// Sources: careportal:307766/307767 (from the case)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Garment end to end → group → item → purchase matrix → scan sale → return → Stock Summary Parameter wise shows purchased - sold + returned per variant', { tag: ['@TC_GARM_129', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'Chain of TC_GARM_013 -> 028 -> 038 -> 044 -> 086 -> 094 -> 114; group/item creation, purchase matrix and the Stock Summary Parameter wise report were never recorded together, and the final per-variant numbers depend on that chain');
  app.meta({ id: 'TC_GARM_129', createsData: false });
  // Open the QA test company QA Garment (the library puts it back to its baseline first)
  await app.useCompany('QA Garment');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Not established (see the fixme reason):
  //   create QA_ group and item with size/colour
  //   purchase matrix
  //   scan sale, sale return
  //   Stock Summary Parameter wise: purchased - sold + returned
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
});
