// TC_SALE_252: Check all the calculations and disocunts on E-way bill
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-055 (Sale checklist row 55)
//   - Group: General
//   - Needs: any trade
// spec-hash: 9be4483af05e9b55
import { test, expect } from '../../lib/fixtures';

test('Check all the calculations and disocunts on E-way bill → in QA GST Computer Hardware', { tag: ['@TC_SALE_252', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_252', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Computer Hardware');
  // Item list (a screen with the side menu)
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  await app.clickText('Statutory Report');
  // Statutory Report > E-Way Bill
  await app.clickText('E-Way Bill', { exact: true });
  await app.sleep(5);
  // Filter: All / Generated / Not Generated
  await app.assertText('Not Generated');
  // Invoice Amount column
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][contains(normalize-space(),"Invoice Amount")]');
  // GST Amount column
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][contains(normalize-space(),"Gst Amount")]');
  // Generate button (submits to the e-way bill portal: not pressed)
  await app.assertVisible('xpath=//button[contains(normalize-space(.),"Generate")]');
  await app.screenshot('TC_SALE_252');
  await app.press('Alt+h');
  await app.sleep(2);
});
