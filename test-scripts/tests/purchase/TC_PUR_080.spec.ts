// TC_PUR_080: Save As Draft (#btnDraft80) then purchase draft menu
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase.md PU-16 (UNVERIFIED)
//   - Data: registered QA_Supplier (GSTIN 09AAACQ1234A1Z2)
// Expected:
//   - Draft not in GSTR-2
// spec-hash: 4c9ce5742b1c363d
import { test, expect } from '../../lib/fixtures';
import * as pur from '../../lib/purchaseSteps';

test('Save As Draft (#btnDraft80) then purchase draft menu → in QA GST Chemist → open Report → Draft not in GSTR-2', { tag: ['@TC_PUR_080', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_080', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA GST Chemist');
  // Shortcut Alt+P: new Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Supplier (registered, GSTIN)
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true, note: 'Pick QA_Supplier (registered, GSTIN)' });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { insideModal: true });
  await app.sleep(2);
  // Supplier invoice no.
  await app.fill('[formcontrolname="entryNo"]', 'QA-D080');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('#txt-itemLinkID-0');
  // Type QA_Item_GST5
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('5');
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST5"]');
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('#txt-batchLinkID-0');
  // Batch QAD80
  await app.press('Q', { note: 'Batch QAD80' });
  await app.press('A');
  await app.press('D');
  await app.press('8');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Expiry 12/28
  await app.press('1');
  await app.press('2');
  await app.press('2');
  await app.press('8');
  await app.press('Enter');
  await app.sleep(1);
  // Qty 3. Live 19-Dec-2026 (run 1, fail_step_46): QA GST Chemist's grid has Unit-2 | PCS columns and no Qty
  // (#txt-quantity-0 absent); the cursor stands in the PCS cell. lib/purchaseSteps.cellAt types the quantity into
  // #txt-quantity-0 when it is there, else into the focused unit/PCS cell (same grid as TC_CPUR_048 / TC_CACC_156).
  await pur.cellAt(app, 0, 'quantity', 3);
  await app.sleep(1);
  // Free: none
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.press('Control+a');
  // Rate 40
  await app.press('4');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-discount1-0');
  await app.press('Enter');
  // Batch Details window (MRP / sale rate of the new batch)
  await app.waitText('Batch Details', { note: 'Batch Details window (MRP / sale rate of the new batch)' });
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(2);
  // Next line
  await app.assertVisible('#txt-itemLinkID-1');
  // 120 + 5% = 126.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"126.00")]');
  // Save As Draft
  await app.click('xpath=//button[starts-with(@id,"btnDraft")]');
  await app.sleep(4);
  // Draft kept; a new empty purchase bill opens
  await app.waitText('Select Party');
  // Close the party list of the next new bill
  await app.press('Escape');
  await app.sleep(1);
  // Close the empty new bill
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
  await app.openScreen('report');
  await app.clickText('Statutory Report');
  await app.clickText('GSTR-2');
  await app.sleep(5);
  await app.press('Alt+d');
  await app.waitText('Date Filter');
  await app.clickText('Ok', { insideModal: true });
  await app.sleep(4);
  await app.waitText('Taxable Purchases');
  // B2B > Taxable Purchases
  await app.clickText('Taxable Purchases');
  await app.press('Enter');
  await app.sleep(4);
  // The draft QA-D080 is not in GSTR-2
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[contains(normalize-space(.),"QA-D080")]]');
  await app.screenshot('TC_PUR_080');
});
