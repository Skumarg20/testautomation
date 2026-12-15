// FE_OS_058: Party Address and Contact Name/Phone columns follow the configuration   (P3, Functional; was TC_CACC_248)
// Expected: the columns are shown with Yes and hidden with No
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; Outstanding Report Configuration 'Party Address' (260) and 'Contact Name/Phone' (261) set by the
// test (put back automatically). A NEW Bill-By-Bill debtor per run with one bill of 1,000.
// TODO live: 'C' in the report opens the Control Room; the config row path 'Outstanding Report Configuration > ...' and the
// column header texts (Party Address / Contact) are not seen.
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

const addr = (h: string) => /address/i.test(h);
const contact = (h: string) => /contact/i.test(h);

test('Address and contact columns follow the configuration → new debtor, bill 1,000 → configuration Party Address Yes, Contact Name/Phone Yes → Outstanding Receivable bill-wise: both columns shown → both No → both hidden',
  { tag: ['@FE_OS_058', '@p3', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_058', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_058');
  await os.saleBill(app, party, 1000, { create: true });

  // 1-2. Yes / Yes
  await app.setSetting('Outstanding Report Configuration > Party Address = Yes');
  await app.setSetting('Outstanding Report Configuration > Contact Name/Phone = Yes');
  await rs.billWise(app, party);
  let g = await rs.readGrid(app);
  await app.screenshot('FE_OS_058_yes');
  expect(g.heads.some(addr), 'Party Address shown').toBe(true);
  expect(g.heads.some(contact), 'Contact Name/Phone shown').toBe(true);

  // 3. No / No
  await app.setSetting('Outstanding Report Configuration > Party Address = No');
  await app.setSetting('Outstanding Report Configuration > Contact Name/Phone = No');
  await rs.billWise(app, party);
  g = await rs.readGrid(app);
  await app.screenshot('FE_OS_058_no');
  expect(g.heads.some(addr), 'Party Address hidden').toBe(false);
  expect(g.heads.some(contact), 'Contact Name/Phone hidden').toBe(false);
  await rs.home(app);
});
