// TC_MCAU_073: Sale serial window: selected count must match the entered quantity
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:mobile, trade:computer, sales, negative, passed
// Preconditions:
//   - Manual steps: Qty 2 -> tick 1 serial (then 3 serials) -> OK
//   - Open question: message text; whether the qty is adjusted to the selection instead. Re-check 2026-11-17: code only (sale.parameterinvetory.component.ts:265-267 returns without closing when QuantityVerify fails); no text
//   - KB: shared-child-components.md section 3 (sale.parameterinvetory close aborts when QuantityVerify fails); onedrive MB_SerialNo.docx#3.1 (counters 'Available Sr.No.' and 'Selected Sr.No.')
//   - Data (made once in this company): group QA_Mobile_Grp (Serial No. Wise, titles Item Serial Number + IMEI, Sale Warranty 12), item QA_Item_IMEI (PCS, MRP 12000, P.Rate 9000, S.Rate 10000), purchase QA-IMEI1 from QA_Supplier with 5 units QASN1..QASN5 / IMEI 356119000000011..015
// Expected:
//   - Window does not close with a mismatch, or the row qty follows the selection; record which
// Destructive: yes
// spec-hash: b6abed791717621d
import { test, expect } from '../../lib/fixtures';

test('Sale serial window: selected count must match the entered quantity → in QA Mobile Trade → go to /dashboard → open Sale Bill → Window does not close with a mismatch, or the row qty follows the sel…', { tag: ['@TC_MCAU_073', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_073', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Mobile Trade');
  // Reload the app on the dashboard (the preferences popup then shows on the first new bill)
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.openScreen('sale_bill');
  // New bill opens with a popup: Select Party, or 'Select Unsaved Bills' when an earlier bill was left unsaved
  await app.sleep(4, { note: 'New bill opens with a popup: Select Party, or \'Select Unsaved Bills\' when an earlier bill was left unsaved' });
  // Close whichever popup is open
  await app.press('Escape');
  await app.sleep(1);
  // Party Name field
  await app.click('[formcontrolname="ledgerName"]');
  // Enter in Party Name opens the Select Party window
  await app.press('Enter', { note: 'Enter in Party Name opens the Select Party window' });
  await app.waitText('Select Party');
  await app.waitText('QA_Party_Debtor');
  // Pick party QA_Party_Debtor in the Select Party window
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true, note: 'Pick party QA_Party_Debtor in the Select Party window' });
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Open the Select Item window
  await app.press('Enter', { note: 'Open the Select Item window' });
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_IMEI');
  // Pick QA_Item_IMEI (serial / IMEI item)
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_IMEI"]', { insideModal: true, note: 'Pick QA_Item_IMEI (serial / IMEI item)' });
  // Serial window opens at once
  await app.waitText('Avl. Serial No');
  await app.sleep(1.5);
  // Selected Serial No: 0
  await app.assertVisible('xpath=//ngb-modal-window//p[span[contains(.,"Selected Serial No")] and strong[normalize-space()="0"]]');
  // Tick QASN1
  await app.click('xpath=(//ngb-modal-window//div[@role="row" and @row-index=string(//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QASN1"]]/@row-index)]//span[contains(@class,"ag-selection-checkbox") and not(contains(@class,"ag-hidden"))])[1]', { insideModal: true });
  // Selected Serial No: 1
  await app.assertVisible('xpath=//ngb-modal-window//p[span[contains(.,"Selected Serial No")] and strong[normalize-space()="1"]]');
  // Save (F10) in the serial window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(2);
  // Bill line qty 1.00
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"1.00")]');
  // Qty cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 2 with 1 serial ticked
  await app.press('2');
  await app.sleep(0.5);
  await app.press('Enter');
  // Serial window opens again
  await app.waitText('Avl. Serial No');
  await app.sleep(1);
  // Selected Serial No: 1
  await app.assertVisible('xpath=//ngb-modal-window//p[span[contains(.,"Selected Serial No")] and strong[normalize-space()="1"]]');
  // Save (F10) in the serial window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(2);
  // Window closes
  await app.assertNotVisible('xpath=//ngb-modal-window//*[contains(text(),"Avl. Serial No")]');
  // Bill line qty 1.00
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"1.00")]');
  await app.screenshot('TC_MCAU_073');
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]');
  await app.sleep(1);
  await app.press('Control+a');
  await app.press('3');
  await app.sleep(0.5);
  await app.press('Enter');
  await app.waitText('Avl. Serial No');
  await app.sleep(1);
  // Tick QASN2
  await app.click('xpath=(//ngb-modal-window//div[@role="row" and @row-index=string(//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QASN2"]]/@row-index)]//span[contains(@class,"ag-selection-checkbox") and not(contains(@class,"ag-hidden"))])[1]', { insideModal: true });
  // Tick QASN3
  await app.click('xpath=(//ngb-modal-window//div[@role="row" and @row-index=string(//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QASN3"]]/@row-index)]//span[contains(@class,"ag-selection-checkbox") and not(contains(@class,"ag-hidden"))])[1]', { insideModal: true });
  // Selected Serial No: 3
  await app.assertVisible('xpath=//ngb-modal-window//p[span[contains(.,"Selected Serial No")] and strong[normalize-space()="3"]]');
  // Save (F10) in the serial window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(2);
  // Bill line qty 3.00
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"3.00")]');
  // Invoice Value 30,000.00 (3 x 10,000)
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(.),"Invoice Value") and contains(.,"30,000.00")]');
  await app.cleanup(async () => {
    // Clean-up: Close the serial window if open
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.sleep(3);
    // Close the bill without saving
    await app.closeForm({ optional: true });
    // Yes, exit without saving
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
