// FE_BT_052: Company plan without the Barcode Design add-on: opening the designer shows the plan rights popup   (P2, Permission)
// Expected: Designer start runs the add-on check and opens the plan rights popup (newPlanRightsPopup) instead of the label setup.
// Source: Downloads/TestCases (3).xlsx, sheet "Barcode Template" (row 53; Verified in App: Blocked: QA company without the Barcode Design add-on needed). Module: utilities (Barcode Template)
// Preconditions (sheet): A QA company whose plan lacks BARCODE-DESIGN
// Test data (sheet): -
// Sheet notes: CONFLICT: Code is inconsistent: listing create/edit rights checks are commented out (barcode-listing.component.ts:257,273,298) while
//   the designer still checks on open; barcode-components-analysis.md 5.1 marks intent as TODO.
// Company QA GST Chemist; data: a QA company whose plan lacks the BARCODE-DESIGN add-on (none exists)
// Steps: lib/barcodeSteps.ts. Written 14-Dec-2026 without the live app (login busy): NOT run yet.
// TODO live: CONFLICT: listing create/edit rights checks are commented out while the designer still checks on open
// TODO live: popup text of newPlanRightsPopup not known (plan / upgrade / add-on words assumed)
import { test, expect } from '../../lib/fixtures';
import * as bc from '../../lib/barcodeSteps';

test('Plan without the Barcode Design add-on: opening the designer shows the plan rights popup → Barcode Template list → Create (F2) → plan rights popup instead of the label setup',
  { tag: ['@FE_BT_052', '@p2', '@utilities', '@barcode', '@permission-plan-add-on'] }, async ({ app }) => {
  test.skip(true, 'Blocked: QA company without the Barcode Design add-on needed (Verified in App)');
  app.meta({ id: 'FE_BT_052', createsData: false });
  await app.useCompany(bc.CHEMIST);
  await bc.openTemplateList(app);
  await bc.newDesign(app);
  await app.screenshot('FE_BT_052');
  expect(await bc.setupOpen(app), 'the label setup does not open').toBe(false);
  await expect(app.page.locator('ngb-modal-window:visible').last(), 'plan rights popup').toContainText(/plan|upgrade|add-?on|buy/i);
  await bc.home(app);
});
