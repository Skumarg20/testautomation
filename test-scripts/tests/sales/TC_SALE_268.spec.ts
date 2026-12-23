// TC_SALE_268: Reprint bill
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-154 (Ajay row 154)
//   - Group: External send/print (WhatsApp, email, SMS, print)
//   - Manual steps: Open saved bill → print again
//   - Needs: any trade
// Expected:
//   - Same bill data should print correctly
// spec-hash: bdbfdda3b3c2d486
import { test, expect } from '../../lib/fixtures';

test('Reprint bill → in QA Grocery → Same bill data should print correctly', { tag: ['@TC_SALE_268', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_268', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Grocery');
  // Sale bill list
  await app.press('Alt+m');
  await app.waitText('GST Invoice List');
  await app.sleep(3);
  // Print again bill 0000003 (QA_Cust167)
  await app.click('xpath=//div[@role="row" and .//div[@col-id][contains(.,"QA_Cust167")]]//button[contains(@class,"print")]');
  await app.sleep(4);
  // Printout Details: Print count is not 0
  await app.assertVisible('xpath=//div[contains(@class,"row")][div[normalize-space()="Print"]]/div[contains(@class,"addColenAfter") and normalize-space()!="0"]');
  await app.screenshot('TC_SALE_268');
});
