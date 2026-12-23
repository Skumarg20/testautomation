// TC_CPUR_081: Purchase Bill list shows Invoice No., date, party, user and amount
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, list, passed
// Preconditions:
//   - Data: at least two purchase bills
//   - Manual steps: Purchase > Bill
//   - KB: careportal:302920#0, e2e_scripts/scenarios/purchase.md (list cols partyBillNo, billDate, tmp_LedgerName, tmp_stationname, Status, totaliteminvoice, Action)
//   - Data: purchases QA-P1, QA-SH1, QA-SH2 (QA Garment setup, November 2026); list period This Month
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - 'Purchase Bill List' shows each bill with Invoice No., date, party, station, status, amount and actions
// spec-hash: de40786282bbea9d
import { test, expect } from '../../lib/fixtures';

test('Purchase Bill list shows Invoice No., date, party, user and amount → in QA Garment → open Purchase List → \'Purchase Bill List\' shows each bill with Invoice No., date, party, s…', { tag: ['@TC_CPUR_081', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_081', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  // Purchase > Bill (list)
  await app.openScreen('purchase_list');
  await app.waitText('Invoice No.');
  await app.sleep(3);
  // Column Invoice No.
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Invoice No."]');
  // Column Date
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Date"]');
  // Column Party
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Party"]');
  // Column Station
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Station"]');
  // Column Status
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Status"]');
  // Column ₹ Amount
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="₹ Amount"]');
  // Column Action
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Action"]');
  // Period filter (opens on Today)
  await app.click('role=button:Today');
  await app.sleep(1);
  // This Month
  await app.click('xpath=//a[normalize-space()="This Month"]');
  await app.sleep(4);
  // Bill row 1 with invoice no., date, party, amount and edit/print actions
  await app.assertVisible('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space()!=""]][.//div[@col-id="billDate" and normalize-space()!=""]][.//div[@col-id="tmp_LedgerName" and normalize-space()!=""]][.//div[@col-id="totaliteminvoice" and contains(.,".")]][.//button[contains(@class,"edit")]])[1]');
  // Bill row 2 likewise
  await app.assertVisible('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space()!=""]][.//div[@col-id="billDate" and normalize-space()!=""]][.//div[@col-id="tmp_LedgerName" and normalize-space()!=""]][.//div[@col-id="totaliteminvoice" and contains(.,".")]][.//button[contains(@class,"edit")]])[2]');
  // Station and Status filled
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Status" and normalize-space()!=""]][.//div[@col-id="tmp_stationname" and normalize-space()!=""]]');
  await app.screenshot('TC_CPUR_081');
  await app.press('Alt+h');
  await app.sleep(2);
});
