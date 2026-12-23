// FE_OS_058: Party Address and Contact Name/Phone columns follow the configuration   (P3, Functional; was TC_CACC_248)
// Expected: the columns are shown with Yes and hidden with No
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; Outstanding Report Configuration 'Party Address' (260) and 'Contact Name/Phone' (261) set by the
// test in the report's Configuration panel (put back at the end). A NEW Bill-By-Bill debtor per run with one bill of 1,000.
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

  // Live 22-Dec-2026 (login 2, run 2): 'Party Address' (260) and 'Contact Name/Phone' (261) are not Control Room rows
  // ('No Control Room setting labelled "Party Address"'); like 'Show Overdue Bill' (263, same subgroup 21, FE_OS_071) they
  // are in the report's own Configuration panel. Set there and put back at the end to what they were.
  // Live 22-Dec-2026 (run 3, panel screenshot): the panel labels are 'Party Address' and 'Contact Phone'.
  // Checks of step 1-2 are soft (a failure is still a failure) so step 3 always runs and leaves both No (run 4 on
  // 22-Dec-2026 stopped after Yes / Yes and left both Yes in the company).
  // 1-2. Yes / Yes
  await rs.billWise(app, party);
  const addrBefore = await rs.setReportConfig(app, 'Party Address', 'Yes');
  await rs.billWise(app, party);
  const contactBefore = await rs.setReportConfig(app, 'Contact Phone', 'Yes');
  await rs.billWise(app, party);
  let g = await rs.readGrid(app);
  await app.screenshot('FE_OS_058_yes');
  await app.note(`Headers with Yes / Yes: ${JSON.stringify(g.heads)}`);
  expect.soft(g.heads.some(addr), 'Party Address shown').toBe(true);
  expect.soft(g.heads.some(contact), 'Contact Name/Phone shown').toBe(true);

  // 3. No / No
  await rs.setReportConfig(app, 'Party Address', 'No');
  await rs.billWise(app, party);
  await rs.setReportConfig(app, 'Contact Phone', 'No');
  await rs.billWise(app, party);
  g = await rs.readGrid(app);
  await app.screenshot('FE_OS_058_no');
  await app.note(`Headers with No / No: ${JSON.stringify(g.heads)}`);
  expect(g.heads.some(addr), 'Party Address hidden').toBe(false);
  expect(g.heads.some(contact), 'Contact Name/Phone hidden').toBe(false);
  // Both are left No (step 3) = the app default for every business type (code KB settings 260/261: '^^^^^^F'). The value
  // found at the start is only logged: run 3 (22-Dec-2026) stopped after setting Party Address = Yes, so 'before' can be
  // a left-over of a broken run, not the QA baseline.
  await app.note(`Found at the start: Party Address ${addrBefore}, Contact Phone ${contactBefore}; left: No / No (app default)`);
  await rs.home(app);
});
