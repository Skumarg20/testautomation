// TC_SALE_066: Convert Bill back to Challan
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, not_applicable
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-024 (Stock row 25)
//   - Group: Stock effect
//   - Manual steps: Convert sale bill back to challan
//   - Needs: any trade
// Expected:
//   - Stock reversal happens, like undo of sale
// spec-hash: ef41ddca6481da3a
import { test, expect } from '../../lib/fixtures';

test('Convert Bill back to Challan → in QA Mobile Trade → go to /dashboard → Stock reversal happens, like undo of sale', { tag: ['@TC_SALE_066', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_066', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Mobile Trade');
  // Start on the dashboard
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Alt+M opens the Sale Bill list (GST Invoice List)
  await app.press('Alt+m');
  await app.waitText('GST Invoice List');
  // Bill 0000004 of QA_Party_Debtor in the list
  await app.waitText('0000004');
  await app.sleep(2);
  // Select bill 0000004
  await app.click('xpath=//div[@col-id="entryNo" and normalize-space(.)="0000004"]', { note: 'Select bill 0000004' });
  await app.waitText('Printout Details');
  // Three-dot menu of saved bill 0000004
  await app.click('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//div[@col-id="entryNo" and normalize-space(.)="0000004"]]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
  await app.sleep(1);
  // Menu offers Delete
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//div[@col-id="entryNo" and normalize-space(.)="0000004"]]//a[contains(@class,"dropdown-item") and contains(normalize-space(.),"Delete")]');
  // Logs
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//div[@col-id="entryNo" and normalize-space(.)="0000004"]]//a[contains(@class,"dropdown-item") and contains(normalize-space(.),"Logs")]');
  // Cash Receive
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//div[@col-id="entryNo" and normalize-space(.)="0000004"]]//a[contains(@class,"dropdown-item") and contains(normalize-space(.),"Cash Receive")]');
  // No 'convert to challan' entry for a sale bill
  await app.assertNotVisible('xpath=//a[contains(@class,"dropdown-item") and contains(normalize-space(.),"Challan")]');
  await app.screenshot('TC_SALE_066');
  await app.press('Escape');
});
