// TC_CSAL_101: Pending quotation picker opens in a Sale Bill only when Load Pending Challan = Selection
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, quotation, settings, conversion, passed
// Preconditions:
//   - Data: pending QA_ quotation for QA_Party1; Sale Quotation = Yes
//   - Manual steps: Sale > Bill -> QA_Party1 with Load Pending Challan = Selection, then Automatic
//   - KB: sales-purchase/10 F4 (pedningQuotationCondition requires loadPendingChallans == 2)
//   - Data: QA_Party_MH with pending quotation SQ00002 (and pending order OS000001)
//   - Settings: Load Pending Challan changed in the sale bill Settings panel (#loadPendingChallans) and put back to Selection by the steps
// Expected:
//   - Selection: pending quotation list is offered; Automatic: it is not
// spec-hash: ae2f6ae4a3b55d8b
import { test, expect } from '../../lib/fixtures';

test('Pending quotation picker opens in a Sale Bill only when Load Pending Challan =… → in QA Pharma Distribution → open Sale Bill → Selection: pending quotation list is offered; Automatic: it is not', { tag: ['@TC_CSAL_101', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_101', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Pharma Distribution');
  await app.openScreen('sale_bill');
  await app.sleep(3);
  // Settings icon on the sale bill
  await app.clickText('Settings');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting');
  // Load Pending Challan = Automatic
  await app.select('#loadPendingChallans', 'Automatic');
  // Close the panel
  await app.press('Escape');
  await app.sleep(1.5);
  // Back to the date
  await app.click('xpath=//input[starts-with(@id,"txtbillDate")]');
  await app.sleep(1);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party QA_Party_MH
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_MH"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Automatic: no pending quotation list
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Pending Quotation")]');
  // Cursor goes to the product cell
  await app.assertVisible('#txt-itemLinkID-0:focus');
  await app.screenshot('TC_CSAL_101_auto');
  // Close the bill
  await app.press('Escape');
  await app.sleep(1.5);
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
  // New bill
  await app.openScreen('sale_bill');
  await app.sleep(3);
  // Settings icon on the sale bill
  await app.clickText('Settings');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting');
  // Load Pending Challan = Selection (as found)
  await app.select('#loadPendingChallans', 'Selection');
  // Close the panel
  await app.press('Escape');
  await app.sleep(1.5);
  // Back to the date
  await app.click('xpath=//input[starts-with(@id,"txtbillDate")]');
  await app.sleep(1);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party QA_Party_MH
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_MH"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Pending orders are offered first
  await app.waitText('Pending Orders of QA_Party_MH');
  // Skip the orders
  await app.press('Escape');
  await app.sleep(2.5);
  // Selection: the pending quotation list is offered
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Pending Quotation")]');
  // Pending quotation SQ00002
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id][normalize-space()="SQ00002"]');
  await app.screenshot('TC_CSAL_101_selection');
  // Skip the quotation
  await app.press('Escape');
  await app.sleep(2.5);
  // Close the bill
  await app.press('Escape');
  await app.sleep(1.5);
  // Exit without saving
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(3);
});
