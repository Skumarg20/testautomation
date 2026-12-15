// FE_OS_064: Patient outstanding bill-wise list with Receive   (P2, Functional; was TC_CHEM_197, absorbs TC_CACC_057)
// Expected: before 800 (bills 500 + 300); after receiving bill 500 in full: its balance 0, total 300
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Chemist; 'Manage Patient/Customer Wise Outstanding' (4128) = Yes (put back automatically).
// Data fix: the chemist item QA_Item_GST12 (rate + 12% GST) cannot make exactly 500 and 300, so the bills are 2 x and 1 x
// QA_Item_GST12 (bill A, bill B) and the expected values come from their Invoice Values: before A + B; after A 0, total B.
// TODO live: Patient Wise Outstanding route (/report/patientOutstandingReport/receivable assumed, code KB report.module.ts:197),
// its patient list, the bill row, the Receive button and its save.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Patient outstanding with Receive → 4128 = Yes → two credit bills for Sample Patient → Patient Wise Outstanding → patient: total = both bills → bill A → Receive in full → bill A balance 0, total = bill B',
  { tag: ['@FE_OS_064', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_064', createsData: true });
  await app.useCompany(rs.CHEMIST);
  await app.ensureSetting('Manage Patient/Customer Wise Outstanding = Yes');
  const party = os.freshName('QA_Party_OS_064');
  const a = await rs.chemistBill(app, party, 2, { create: true });
  const b = await rs.chemistBill(app, party, 1);

  const open = async (shot: string): Promise<rs.Grid> => {
    await rs.home(app);
    await app.goto('/report/patientOutstandingReport/receivable');
    await app.sleep(5);
    await app.fill('input#SearchBox >> visible=true', rs.PATIENT, { optional: true, note: `Search ${rs.PATIENT}` });
    await app.sleep(2.5);
    await app.click(`xpath=(//div[@role="row"]//div[@col-id][normalize-space()="${rs.PATIENT}"])[1]`, { note: rs.PATIENT });
    await app.press('Enter', { note: 'Bill-wise list of the patient' });
    await app.sleep(4);
    const g = await rs.readGrid(app);
    await app.screenshot(shot);
    return g;
  };
  const bal = (g: rs.Grid, no: string): number => {
    const r = g.rows.find((x) => Object.values(x).some((v) => v.split(/\s+/)[0] === no));
    const k = r && Object.keys(r).filter((h) => /outstanding|balance/i.test(h)).pop();
    return r && k ? os.num(r[k]) : NaN;
  };

  // before: both bills
  let g = await open('FE_OS_064_before');
  expect(bal(g, a.no) + bal(g, b.no), 'before: total of both bills').toBeCloseTo(a.value + b.value, 0);

  // 1. bill A -> Receive in full
  await app.click(`xpath=(//div[@role="row"][.//div[contains(normalize-space(.),"${a.no}")]])[1]`, { note: `Bill ${a.no}` });
  await app.click('xpath=(//button[contains(normalize-space(),"Receive")])[1]', { note: 'Receive' });
  await app.sleep(3);
  await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save") or normalize-space()="SAVE" or normalize-space()="OK"])[last()]', { insideModal: true, note: `Receive ${a.value}: save` });
  await app.sleep(4);

  // after: A 0, total = B
  g = await open('FE_OS_064_after');
  expect(Number.isNaN(bal(g, a.no)) ? 0 : bal(g, a.no), 'bill A balance 0').toBe(0);
  expect(bal(g, b.no), 'total = bill B').toBeCloseTo(b.value, 0);
  await rs.home(app);
});
