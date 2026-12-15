// FE_OS_057: Undeposited PDC keeps the bill open; With P.D.C. shows Actual Outstanding = balance - PDC   (P1, Functional; was TC_CACC_249, absorbs TC_CACC_178)
// Expected: bill balance stays 1,000 (a PDC only writes pdcchequeamount); With P.D.C.: PDC 400 and Actual Outstanding 600 columns
//           shown; Without: those columns hidden
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; Control Room 'PDC Management System' (4083) = Yes and Outstanding Report Configuration
// 'With/Without P.D.C.' (262) set by the test (both put back automatically). A NEW Bill-By-Bill debtor per run, bill 1,000,
// P.D.Cheques /Cash receipt 400 adjusted to it.
// TODO live: PDC receipt screen (/transaction/voucher/pdc-receipt/63) cheque cells; the config row path
// 'Outstanding Report Configuration > With/Without P.D.C.' and its option texts ('With' / 'Without'); PDC column headers.
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Undeposited PDC keeps the bill open → PDC Management System = Yes → new debtor, bill 1,000 → P.D.Cheques receipt 400 Agst the bill → With P.D.C.: bill 1,000, PDC 400, Actual Outstanding 600 → Without: PDC columns hidden',
  { tag: ['@FE_OS_057', '@p1', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_057', createsData: true });
  await app.useCompany(os.COMPANY);
  await app.ensureSetting('PDC Management System = Yes');
  const party = os.freshName('QA_Party_OS_057');
  const bill = await os.saleBill(app, party, 1000, { create: true });

  // 1. PDC receipt 400 adjusted to the bill
  await rs.pdcReceipt(app, party, 400, bill);

  // 2-3. With P.D.C.
  await app.setSetting('Outstanding Report Configuration > With/Without P.D.C. = With');
  await rs.billWise(app, party);
  let g = await rs.readGrid(app);
  await app.screenshot('FE_OS_057_with');
  let row = rs.billRows(g).find((r) => r.BillNo === bill);
  expect(row, 'bill listed').toBeTruthy();
  expect(os.num(row!['col:Outstanding']), 'bill balance stays 1,000').toBe(1000);
  const pdcHead = g.heads.find((h) => /p\.?\s*d\.?\s*c|post\s*dated/i.test(h));
  const actHead = g.heads.find((h) => /actual/i.test(h));
  expect(pdcHead, 'PDC column shown').toBeTruthy();
  expect(actHead, 'Actual Outstanding column shown').toBeTruthy();
  expect(os.num(row![pdcHead!]), 'PDC 400').toBe(400);
  expect(os.num(row![actHead!]), 'Actual Outstanding 600').toBe(600);

  // 4-5. Without
  await app.setSetting('Outstanding Report Configuration > With/Without P.D.C. = Without');
  await rs.billWise(app, party);
  g = await rs.readGrid(app);
  await app.screenshot('FE_OS_057_without');
  expect(g.heads.filter((h) => /p\.?\s*d\.?\s*c|post\s*dated|actual/i.test(h)), 'PDC columns hidden').toEqual([]);
  row = rs.billRows(g).find((r) => r.BillNo === bill);
  expect(os.num(row?.['col:Outstanding']), 'bill balance 1,000').toBe(1000);
  await rs.home(app);
});
