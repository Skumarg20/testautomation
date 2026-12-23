// TC_CPUR_216: Stock effect of every inward / outward document (purchase, challan, return, receive, issue, order, quotation)
// Source YAML: test-cases/trades/common_purchase_stock.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: inventory   Priority: p1   Category: CORE
// Tags: trade:all, stock, e2e, unverified, hand-written, not-run-yet
// Preconditions:
//   - Data: QA_ item stock 50 in Main Store
//   - Open question: re-checked KB - careportal:301203 describes the purchase return challan without the party account effect, but not its stock movement; the challan stock move is still a static inference.
//   - Manual steps: after each document check the item stock: purchase order 10; purchase quotation 10; purchase challan 10; bill from that challan; purchase bill 10; purchase return challan 2; purchase return 3; stock receive 4; stock issue 5
//   - KB: careportal:298381#0 (stock receive adds), careportal:297094#0 (stock issue releases), codekb md datatype-reference (document-only types), journeys.md (challan-to-bill does not move stock again); careportal:301203#1, careportal:296725#0 (re-checked)
// Expected:
//   - Order 50, quotation 50, challan 60, bill from challan 60, purchase bill 70, return challan 68, return 65, stock receive 69, stock issue 64
// Sources: careportal:298381, 297094, 301203; datatype-reference
// FIXME: The challan / return-challan stock movement is a static inference in the case (open question) and purchase challan, quotation, return challan, bill-from-challan flows are not all recorded
import { test, expect } from '../../lib/fixtures';

test('Stock effect of each purchase document → stock 50 → order, quotation (50), challan (60), bill from challan (60), bill (70), return challan (68), return (65), receive (69), issue (64)', { tag: ['@TC_CPUR_216', '@p1', '@inventory'] }, async ({ app }) => {
  test.fixme(true, 'The challan / return-challan stock movement is a static inference in the case (open question) and purchase challan, quotation, return challan, bill-from-challan flows are not all recorded');
  app.meta({ id: 'TC_CPUR_216', createsData: true });
  await app.useCompany('QA GST Billing General');
});
