// FE_OS_076: Purchase return adjusted against a purchase bill reduces payable   (P2, Integration)
// Expected: the bill balance is 1,500
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill supplier (Sundry Creditors) per run; purchase bill 2,000 = QA_Item_Exempt
// 40 x 50; purchase return 500 = 10 x 50, adjusted Agst the bill.
// TODO live: purchase of QA_Item_Exempt in this company (batch / expiry cells?), the purchase-return path (menu 'Return', Tab
// save -> Bill Adjustment as the sale-return remark), the payable report title (lib/outstandingReportSteps.ts).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Purchase return reduces the payable → new supplier → Purchase bill 2,000 → Purchase Return 500 → Bill Adjustment Agst Ref the bill → F10 → Outstanding Payable: bill balance 1,500',
  { tag: ['@FE_OS_076', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_076', createsData: true });
  await app.useCompany(os.COMPANY);
  const supplier = os.freshName('QA_Supplier_OS_076');

  // 1. Purchase bill 2,000
  await rs.purchaseBill(app, supplier, 2000, { create: true });
  // 2. Return 500 adjusted against it
  await rs.purchaseReturnAgst(app, supplier, 500, 2000);

  // 3. Outstanding Payable for the supplier
  await rs.billWise(app, supplier, 'payable');
  const g = await rs.readGrid(app);
  await app.screenshot('FE_OS_076');
  const rows = rs.billRows(g).filter((r) => os.num(r['col:BillAmt']) === 2000);
  expect(rows.length, 'the purchase bill is listed').toBe(1);
  expect(os.num(rows[0]['col:Outstanding']), 'bill balance 1,500').toBe(1500);
  await rs.home(app);
});
