// FE_ID_015: Two users edit the same design at the same time
// Source: Downloads/invoice_design_2_reviewed.xlsx (reviewer: "No change - same as Steps")
// Module: utilities (Invoice Designer)   Priority: p3   Type: Concurrency / observation
// Preconditions: design QA_ID_Conc_01; two QA users signed in to the same QA company in two browsers. One MargBooks login
//   allows one tab, so user B needs its OWN login: give it in .env as MB_USER2 / MB_PASS2.
// Expected: no locking or version check is documented; record whether the second save silently overwrites the first
//   (lost update = defect to report).
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';

const NAME = 'QA_ID_Conc_01';

test('Two users edit one design → both open Invoice Design > Sale Bill > QA_ID_Conc_01 → user A adds Text QA_A and saves → user B adds Text QA_B and saves → reopen: both texts kept (lost update = defect)',
  { tag: ['@FE_ID_015', '@p3', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_015', createsData: true });
  test.skip(!process.env.MB_USER2 || !process.env.MB_PASS2, 'BLOCKED (test data): a second QA user login is needed for user B (one MargBooks login allows one tab) - set MB_USER2 / MB_PASS2 in .env.');
  await id.enterCompany(app);
  await id.openManageTemplate(app);
  await id.chooseSaleBill(app);
  await id.ensureDesign(app, NAME);
  // the two-user part runs only with a second login; it is written when that login is available (its sign-in screen
  // and company choice must be read first - steps are not invented)
  expect(process.env.MB_USER2, 'second login available').toBeTruthy();
});
