// TC_SALE_251: Verify action column buttons if they are working properly or not
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-054 (Sale checklist row 54)
//   - Group: General
//   - Needs: any trade
// Expected:
//   - Action column: Edit opens the bill for modification, Print prints it again, the three-dot menu offers Delete, Logs (bill change log) and Cash Receive
// spec-hash: bca7df227460df43
import { test, expect } from '../../lib/fixtures';

test('Verify action column buttons if they are working properly or not → in QA Grocery → Action column: Edit opens the bill for modification, Print prints it…', { tag: ['@TC_SALE_251', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_251', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Grocery');
  // Sale bill list
  await app.press('Alt+m');
  await app.waitText('GST Invoice List');
  await app.sleep(3);
  // Action: Print
  await app.click('xpath=//div[@role="row" and .//div[@col-id][contains(.,"QA_Cust167")]]//button[contains(@class,"print")]');
  await app.sleep(4);
  // Printout Details: Print count is not 0
  await app.assertVisible('xpath=//div[contains(@class,"row")][div[normalize-space()="Print"]]/div[contains(@class,"addColenAfter") and normalize-space()!="0"]');
  // Action: three-dot menu
  await app.click('xpath=//div[@role="row" and .//div[@col-id][contains(.,"QA_Cust167")]]//action/button[not(contains(@class,"edit")) and not(contains(@class,"print"))]');
  await app.sleep(1);
  // Menu: Delete
  await app.assertVisible('xpath=//div[@role="row" and .//div[@col-id][contains(.,"QA_Cust167")]]//a[normalize-space()="Delete"] | //div[@role="row" and .//div[@col-id][contains(.,"QA_Cust167")]]//button[normalize-space()="Delete"]');
  // Menu: Logs
  await app.assertVisible('xpath=//div[@role="row" and .//div[@col-id][contains(.,"QA_Cust167")]]//*[contains(@class,"dropdown-item") and normalize-space()="Logs"]');
  // Menu: Cash Receive
  await app.assertVisible('xpath=//div[@role="row" and .//div[@col-id][contains(.,"QA_Cust167")]]//*[contains(@class,"dropdown-item") and normalize-space()="Cash Receive"]');
  await app.screenshot('TC_SALE_251_menu');
  // Open Logs
  await app.click('xpath=//div[@role="row" and .//div[@col-id][contains(.,"QA_Cust167")]]//*[contains(@class,"dropdown-item") and normalize-space()="Logs"]');
  // Logs popup (Modify Date, Device, Field, Old/New Values)
  await app.waitText('Old Values');
  await app.assertText('Bill No:0000003');
  await app.screenshot('TC_SALE_251_logs');
  await app.press('Escape');
  await app.sleep(2);
  // Action: Edit (F3)
  await app.click('xpath=//div[@role="row" and .//div[@col-id][contains(.,"QA_Cust167")]]//button[contains(@class,"edit")]');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Bill 0000003 opens for modification
  await app.assertValue('[formcontrolname="PatientName"]', 'QA_Cust167');
  await app.screenshot('TC_SALE_251_edit');
  // Leave without changes
  await app.press('Alt+h');
  await app.sleep(2);
});
