// FE_RD_036: Trade variables are available in the sale report designer (Doctor Name for chemist)   (P3, Functional)
// Expected: Doctor Name field is offered and printed for the bill
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA Chemist. Precondition: a sale bill with a doctor today (existing data; jira:MBC-16425).
// TODO live: the doctor's name on today's QA Chemist bill (DOCTOR below) - make such a bill first if there is none.
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

const COMPANY = 'QA Chemist';
const REPORT = 'QA_RD_Doctor';
const DOCTOR = process.env.MB_RD_DOCTOR ?? 'QA Doctor';   // TODO live

test('Doctor Name in the chemist sale report designer → QA Chemist → Report Designer → Sale → Create New QA_RD_Doctor → Doctor Name field offered → add it, Save → Report > Report Designer > QA_RD_Doctor today → Preview prints the doctor of the bill',
  { tag: ['@FE_RD_036', '@p3', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_036', createsData: true });
  await rd.enterCompany(app, COMPANY);
  await rd.openDesigner(app);
  await rd.chooseType(app, 'Sale');
  if (!(await rd.reportNames(app.page)).includes(REPORT)) {
    const fr = await rd.createNew(app, REPORT);
    await rd.expandDataTree(app, fr);
    expect(await rd.fieldNode(fr, 'Doctor Name'), 'Doctor Name field is offered').not.toBeNull();
    await rd.addFields(app, fr, ['Bill No', 'Doctor Name']);
    await rd.saveDesign(app);
  } else {
    const fr = await rd.openReport(app, REPORT);
    expect(await rd.designHas(fr, 'Doctor Name'), 'QA_RD_Doctor carries the Doctor Name field').toBe(true);
  }
  await rd.runFromMenu(app, REPORT);
  const p = rd.thisMonth();
  await rd.setPeriod(app, p.to, p.to);
  const text = await rd.runPreview(app);
  await app.note(`Preview text (start): ${text.slice(0, 400)}`);
  expect(text, 'the doctor name is printed for the bill').toContain(DOCTOR);
});
