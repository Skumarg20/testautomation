// TC_SALE_246: Verify Invoice templates(Thermal,Full page,Pharma,chemist billing, general, landscape, Dmp half page , Dmp Full page ,Bill to ship to ,...
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-036 (Sale checklist row 36)
//   - Group: General
//   - Scenario: Verify Invoice templates(Thermal,Full page,Pharma,chemist billing, general, landscape, Dmp half page , Dmp Full page ,Bill to ship to , Parameter Page)
//   - Needs: any trade
//   - Data: saved sale bill 0000003 of QA_Party_Debtor (each run updates it once)
// Destructive: yes
// spec-hash: a985ed51bb9616bc
import { test, expect } from '../../lib/fixtures';

test('Verify Invoice templates(Thermal,Full page,Pharma,chemist billing, general, lan… → in QA Mobile Trade → go to /dashboard → save', { tag: ['@TC_SALE_246', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_246', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Mobile Trade');
  // Start on the dashboard
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Alt+M opens the Sale Bill list (GST Invoice List)
  await app.press('Alt+m');
  await app.waitText('GST Invoice List');
  // Bill 0000003 of QA_Party_Debtor in the list
  await app.waitText('0000003');
  await app.sleep(2);
  // Select bill 0000003
  await app.click('xpath=//div[@col-id="entryNo" and normalize-space(.)="0000003"]', { note: 'Select bill 0000003' });
  await app.waitText('Printout Details');
  // Pencil: open saved bill 0000003
  await app.click('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//div[@col-id="entryNo" and normalize-space(.)="0000003"]]//button[contains(@class,"edit")]');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // F10: first goes to Bill Discount
  await app.press('F10');
  await app.sleep(1.5);
  // F10: save; the Print window opens
  await app.press('F10');
  // Print window with the invoice format list
  await app.waitText('Select Format');
  // Only the Para-Serial-Page format is set up in this company
  await app.assertOptions('#format', 'Para-Serial-Page');
  await app.assertText('Preview');
  await app.screenshot('TC_SALE_246');
  // Close the print window without printing
  await app.press('Escape');
  await app.sleep(2);
});
