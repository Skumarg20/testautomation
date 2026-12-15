// TC_SALE_278: Check printout and print after modification details
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-052 (Sale checklist row 52)
//   - Group: External send/print (WhatsApp, email, SMS, print)
//   - Needs: any trade
//   - Data: saved sale bill 0000003 of QA_Party_Debtor
// Expected:
//   - Printout Details in the sale list shows the Print count, which increases when the bill is printed
//   - After the bill is modified, Print After Modification increases
// Destructive: yes
// spec-hash: d3fda5b7b4eeaaa1
import { test, expect } from '../../lib/fixtures';

test('Check printout and print after modification details → in QA Mobile Trade → go to /dashboard → save → Printout Details in the sale list shows the Print count, which increa…', { tag: ['@TC_SALE_278', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_278', verifiedOn: '2026-11-18', createsData: true });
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
  // Printout Details box shows Print and Print After Modification counters
  await app.assertText('Print After Modification');
  // Print icon of the bill
  await app.click('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//div[@col-id="entryNo" and normalize-space(.)="0000003"]]//button[contains(@class,"print")]');
  await app.sleep(5);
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
  // Print counter is no longer 0 after printing
  await app.assertVisible('xpath=//div[normalize-space(.)="Print"]/following-sibling::div[normalize-space(.)!="0"]');
  // Pencil: open the printed bill for modification
  await app.click('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//div[@col-id="entryNo" and normalize-space(.)="0000003"]]//button[contains(@class,"edit")]');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // F10: first goes to Bill Discount
  await app.press('F10');
  await app.sleep(1.5);
  // F10: save the modified bill
  await app.press('F10');
  // Print window opens after the update
  await app.waitText('Select Format');
  // Close the print window
  await app.press('Escape');
  await app.sleep(2);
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
  // Print After Modification counter is no longer 0 after the bill was modified
  await app.assertVisible('xpath=//div[normalize-space(.)="Print After Modification"]/following-sibling::div[normalize-space(.)!="0"]');
  await app.screenshot('TC_SALE_278');
});
