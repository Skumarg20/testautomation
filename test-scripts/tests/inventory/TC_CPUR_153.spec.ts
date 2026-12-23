// TC_CPUR_153: Stock Receive is exempt from the purchase GST-party validation
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: inventory   Priority: p3
// Tags: trade:all, stock, gst, passed
// Preconditions:
//   - Data: un-registered party
//   - Manual steps: Stock Receive from that party with a taxable item -> Save
//   - Open question: re-checked KB - datatype-reference confirms Stock Receive (19) is exempt; the other purchase types fail with 'TAX are missing' (13 2.3) under the conditions in that doc - no user-facing doc.
//   - KB: codekb md datatype-reference (dataType 16-49 purchase-side GST-party validation; Stock Receive (19) is exempt); 13-configuration 2.3 ('TAX are missing' failure for a GST company) (re-checked)
//   - Data: QA_Supplier_URD (Sundry Creditors, Uttar Pradesh, unregistered, no GSTIN), created earlier for this case
// Expected:
//   - Stock Receive saves without a GST-party validation error
// Destructive: yes
// spec-hash: 0525d54c0fd5cbf2
import { test, expect } from '../../lib/fixtures';

test('Stock Receive is exempt from the purchase GST-party validation → in QA GST Chemist → save → Stock Receive saves without a GST-party validation error', { tag: ['@TC_CPUR_153', '@p3', '@inventory'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_153', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Chemist');
  // Item list
  await app.press('Alt+i');
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Current stock of QA_Item_GST12: each run receives 1 more, so it makes the invoice no. unique per run
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]]//div[@col-id="multiunitdetails"]', 'stk', { note: 'Current stock of QA_Item_GST12: each run receives 1 more, so it makes the invoice no. unique per run' });
  await app.press('Alt+h');
  await app.sleep(3);
  // Shortcut Alt+U: Stock Receive
  await app.press('Alt+u', { note: 'Shortcut Alt+U: Stock Receive' });
  // Party list (creditors)
  await app.waitText('Select Party');
  // Pick QA_Supplier_URD (unregistered, no GSTIN)
  await app.sleep(2, { note: 'Pick QA_Supplier_URD (unregistered, no GSTIN)' });
  // Pick QA_Supplier_URD (registered, GSTIN)
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_URD"]', { insideModal: true, note: 'Pick QA_Supplier_URD (registered, GSTIN)' });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { insideModal: true });
  await app.sleep(2);
  // Supplier invoice no.
  await app.fill('[formcontrolname="entryNo"]', 'QA-SR{ctx.stk}-{today}');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('#txt-itemLinkID-0');
  // Type QA_Item_GST12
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
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('#txt-batchLinkID-0');
  // Batch QASR1
  await app.press('Q', { note: 'Batch QASR1' });
  await app.press('A');
  await app.press('S');
  await app.press('R');
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Expiry 12/28
  await app.press('1');
  await app.press('2');
  await app.press('2');
  await app.press('8');
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-quantity-0');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Free: none
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.press('Control+a');
  // Rate 80
  await app.press('8');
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
  // No input GST from an unregistered supplier
  await app.assertText('CGST 0.00%');
  // Invoice Value 80.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"80.00")]');
  // Save (F10 goes footer -> save)
  await app.press('F10');
  await app.sleep(3);
  await app.press('F10');
  await app.sleep(3);
  await app.press('F10');
  await app.sleep(3);
  // Last F10 (from the Bill Value field) saves
  await app.press('F10');
  // Saved: a new Stock Receive opens with its party list
  await app.waitText('Select Party', { note: 'Saved: a new Stock Receive opens with its party list' });
  // No GST-party validation error
  await app.assertNotVisible('xpath=//*[contains(text(),"TAX are missing")]');
  await app.screenshot('TC_CPUR_153');
  // Close the party list of the next new Stock Receive
  await app.press('Escape', { note: 'Close the party list of the next new Stock Receive' });
  await app.sleep(1);
  // Esc Close the empty form
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(2);
});
