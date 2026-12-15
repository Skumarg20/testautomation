// TC_SALE_259: Check Agency Wise Billing,Salt Wise Billing ,Substitute Wise Billing And Category Wise Billing in Transactions Times.
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-084 (Sale checklist row 84)
//   - Group: General
//   - Needs: any trade
//   - Setting: Filter Item Based on = Agency Wise (as found; the steps do not change it)
// Expected:
//   - In the sale bill item window (Space on the Product cell) F9 Company opens the Filter window with the company (agency) list; ticking a company and Ok lists only that company's items
// spec-hash: 105bdd8e562cc4ac
import { test, expect } from '../../lib/fixtures';

test('Check Agency Wise Billing,Salt Wise Billing ,Substitute Wise Billing And Catego… → in QA Billing General → In the sale bill item window (Space on the Product cell) F9 Company o…', { tag: ['@TC_SALE_259', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_259', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['Filter Item Based on = Agency Wise'] });
  // Precondition: Filter Item Based on = Agency Wise
  await app.ensureSetting('Filter Item Based on = Agency Wise', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(5);
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Select Item');
  await app.waitText('QA_Item_GST12');
  // Item window offers F9 Company
  await app.assertVisible('xpath=//ngb-modal-window//button[contains(.,"F9") and contains(.,"Company")]');
  // Company wise filter
  await app.press('F9');
  await app.waitText('Filter');
  // Filter window lists Company Name
  await app.assertVisible('xpath=(//ngb-modal-window)[last()]//*[normalize-space()="Company Name"]');
  await app.screenshot('f259_Company');
  // Tick company (agency) Others
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true });
  await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(3);
  // Filter window closed
  await app.assertNotVisible('xpath=//ngb-modal-window//*[normalize-space()="Company Name"]');
  // Items of company Others are listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]');
  await app.screenshot('TC_SALE_259');
  // Close the item list
  await app.press('Escape');
  await app.sleep(1.5);
  // Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
});
