// FE_RD_032: Party / Item / Category / Company filters narrow a designed report   (P2, Functional)
// Expected: Only QA_Party_A bills are shown (filter string 'Custom^...' sent with the selected party/category/company/item)
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Billing General: two credit sale bills this month to two NEW parties (run-unique names standing for
// QA_Party_A / QA_Party_B; lib/outstandingSteps.ts). QA_RD_SaleDaily is made in that company when missing.
// TODO live: the filter popup of the custom report window (CustomPreviewFilter) - its button and Party picker.
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';
import * as os from '../../lib/outstandingSteps';

test('Party filter narrows a designed report → bills to party A and party B this month → Report > Report Designer > QA_RD_SaleDaily → Filter: Party = A → Preview → only A\'s bills',
  { tag: ['@FE_RD_032', '@p2', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_032', createsData: true });
  await app.useCompany(os.COMPANY);
  const a = os.freshName('QA_Party_A');
  const billA = await os.saleBill(app, a, 1000, { create: true });
  const b = os.freshName('QA_Party_B');
  const billB = await os.saleBill(app, b, 500, { create: true });

  await rd.enterCompany(app, os.COMPANY);
  await rd.openDesigner(app);
  await rd.ensureReport(app, 'Sale', rd.SALE_REPORT);

  await rd.runFromMenu(app, rd.SALE_REPORT);
  const p = rd.thisMonth();
  await rd.setPeriod(app, p.from, p.to);
  // 2. the filter: Party = A
  await app.watchRequests('Custom');
  await app.click(rd.reportButton('Filter'), { note: 'Open the filter' });
  await app.sleep(2);
  await app.fill('ngb-modal-window input#SearchBox >> visible=true', a, { insideModal: true, note: `Party ${a}` });
  await app.sleep(2);
  await app.click(`xpath=//ngb-modal-window//*[normalize-space(.)="${a}"]`, { insideModal: true });
  await app.click('xpath=//ngb-modal-window//button[normalize-space(.)="OK" or normalize-space(.)="Apply" or normalize-space(.)="Ok"]', { insideModal: true, note: 'Apply the filter' });
  await app.sleep(2);
  // 3. Preview
  const text = await rd.runPreview(app);
  await app.note(`Preview text (start): ${text.slice(0, 600)}`);
  expect(text, "A's bill is shown").toContain(billA);
  expect(text, "B's bill is not shown").not.toContain(billB);
  expect(text, 'party B is not shown').not.toContain(b);
});
