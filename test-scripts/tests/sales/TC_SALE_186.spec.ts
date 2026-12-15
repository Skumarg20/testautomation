// TC_SALE_186: Click on create button and check grid is properly initialized
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-002 (Sale checklist row 2)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Needs: any trade
// Expected:
//   - Create/F2 opens a new sale bill with the Select Party window
//   - The grid has one empty line with columns Product, Packing, Qty, Rate, Disc 1.%, Amount, Action; Date = today, Bill Discount 0.00, Invoice Value 0.00
// spec-hash: 3f29cb375ea1ecad
import { test, expect } from '../../lib/fixtures';

test('Click on create button and check grid is properly initialized → in QA Mobile Trade → go to /dashboard → Create/F2 opens a new sale bill with the Select Party window', { tag: ['@TC_SALE_186', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_186', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Mobile Trade');
  // Start on the dashboard
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Alt+M opens the Sale Bill list (GST Invoice List)
  await app.press('Alt+m');
  await app.waitText('GST Invoice List');
  // List loaded
  await app.waitText('Bill & User Details');
  await app.sleep(3);
  // Create/F2 button of the list
  await app.click('xpath=//button[contains(normalize-space(.),"Create/F2")]');
  // New bill opens with the Select Party window
  await app.waitText('Select Party', { note: 'New bill opens with the Select Party window' });
  // Close the Select Party window to look at the empty bill
  await app.press('Escape', { note: 'Close the Select Party window to look at the empty bill' });
  await app.sleep(1);
  // Party Name empty
  await app.assertValue('[formcontrolname="ledgerName"]', '');
  // Date defaults to today
  await app.assertValue('xpath=//input[contains(@class,"mat-datepicker-input")]', '{today}');
  // Bill No. field shown
  await app.assertVisible('xpath=//input[@formcontrolname="entryNo" and string-length(@value)>0] | //input[@formcontrolname="entryNo"]');
  // Grid column Product
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell") and contains(normalize-space(.),"Product")]');
  // Grid column Packing
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell") and contains(normalize-space(.),"Packing")]');
  // Grid column Qty
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell") and contains(normalize-space(.),"Qty")]');
  // Grid column Rate
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell") and contains(normalize-space(.),"Rate")]');
  // Grid column Disc
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell") and contains(normalize-space(.),"Disc")]');
  // Grid column Amount
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell") and contains(normalize-space(.),"Amount")]');
  // Grid column Action
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell") and contains(normalize-space(.),"Action")]');
  // First grid line (Product cell) is ready for input
  await app.assertVisible('#txt-itemLinkID-0');
  // Only one empty line, no leftover lines
  await app.assertNotVisible('#txt-itemLinkID-1');
  // Bill discount 0.00
  await app.assertValue('[formcontrolname="billDiscountInPercent"]', '0.00');
  // Invoice Value 0.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"0.00")]');
  await app.assertText('Total Disc.');
  await app.screenshot('TC_SALE_186');
  // Close the empty bill
  await app.closeForm();
});
