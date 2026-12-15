// FE_RD_035: Branch selection for a designed report in a head-office company   (P3, Functional)
// Expected: Branch selector is shown only for an HO company with more than one company; output holds only that branch's bills
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// BLOCKED: QA HO company with branches needed (none of the QA companies is a head office with branches).
// TODO live: HO company name, branch name, branch selector id (CustomPreview IsHObranch).
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

const HO_COMPANY = 'QA GST Chemist';       // TODO live: a QA head-office company with branches
const BRANCH = 'QA Branch 1';               // TODO live

test('Branch filter of a designed report → HO company → Report > Report Designer > QA_RD_SaleDaily → branch selector shown → choose one branch → Preview → only that branch\'s bills',
  { tag: ['@FE_RD_035', '@p3', '@utilities', '@report-designer'] }, async ({ app }) => {
  test.skip(true, 'Blocked: QA HO company with branches needed');
  app.meta({ id: 'FE_RD_035', createsData: false });
  await rd.enterCompany(app, HO_COMPANY);
  await rd.runFromMenu(app, rd.SALE_REPORT);
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Branch")]/following::select[1]', { note: 'Branch selector shown' });
  await app.select('xpath=//*[contains(normalize-space(.),"Branch")]/following::select[1]', BRANCH);
  const text = await rd.runPreview(app);
  expect(text, 'output holds the chosen branch').toContain(BRANCH);
});
