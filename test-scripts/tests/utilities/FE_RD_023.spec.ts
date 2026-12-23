// FE_RD_023: A deleted custom report disappears from the Report menu   (P1, Integration)
// Expected: QA_RD_DelMe2 is no longer offered to run
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Precondition QA_RD_DelMe2 saved and visible under Report > Report Designer (made when missing).
// TODO live: the Report > Report Designer group path in the side menu (lib/reportDesignerSteps.menuOffers); which API
//            feeds the menu entries is not traced (sheet).
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

const NAME = 'QA_RD_DelMe2';

test('Deleted report leaves the Report menu → QA_RD_DelMe2 offered under Report > Report Designer → delete it in Report Designer (Yes) → reload (Ctrl+F5) → Report > Report Designer: QA_RD_DelMe2 not offered',
  { tag: ['@FE_RD_023', '@p1', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_023', createsData: true });
  await rd.enterCompany(app);
  await rd.openDesigner(app);
  await rd.ensureReport(app, 'Sale', NAME, ['Bill No']);
  await app.reload();
  expect(await rd.menuOffers(app, NAME), 'precondition: QA_RD_DelMe2 is offered in the Report menu').toBe(true);

  // 1. delete it in Report Designer
  await rd.openDesigner(app);
  await rd.chooseType(app, 'Sale');
  await rd.selectReport(app, NAME);
  await rd.deleteSelected(app, 'Yes');
  // 2. reload; 3. Report > Report Designer
  await app.reload();
  expect(await rd.menuOffers(app, NAME), 'QA_RD_DelMe2 is no longer offered to run').toBe(false);
});
