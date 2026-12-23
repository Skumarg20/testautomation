// TC_CPUR_069: GST Summary window before save shows taxable value and tax per slab
// Source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:all, gst, ui, passed
// Preconditions:
//   - Manual steps: purchase bill with 5% and 18% items -> proceed to save -> GST Summary
//   - KB: careportal:296545#3 (the GST Summary ... then Save / F10), Import transaction and GST Implimentation.docx#2
//   - Data: QA_Supplier registered (GSTIN 09AAACQ1234A1Z2, Uttar Pradesh)
// Expected:
//   - GST Summary lists each slab with taxable and tax amounts; totals equal the bill footer
// Destructive: yes
// spec-hash: a7ed46127b673bc8
import { test, expect } from '../../lib/fixtures';

test('GST Summary window before save shows taxable value and tax per slab → in QA GST Computer Hardware → save → GST Summary lists each slab with taxable and tax amounts; totals equa…', { tag: ['@TC_CPUR_069', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_069', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA GST Computer Hardware');
  await app.press('Alt+h');
  await app.sleep(3);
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
  await app.fill('[formcontrolname="entryNo"]', 'QA-T069');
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
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Free: none
  await app.press('Enter');
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Purchase rate 80
  await app.press('8');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Disc: none
  await app.press('Enter');
  await app.sleep(2);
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
  await app.assertVisible('#txt-quantity-1');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 2
  await app.press('2');
  await app.press('Enter');
  await app.sleep(1);
  // Free: none
  await app.press('Enter');
  await app.assertVisible('#txt-salePurchaseRate-1');
  await app.sleep(1);
  await app.press('Control+a');
  // Purchase rate 20
  await app.press('2');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Disc: none
  await app.press('Enter');
  await app.sleep(2);
  // 80 + 9.60 + 40 + 2.00 = 131.60
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"131.60")]');
  // F10 before save opens GST Summary
  await app.press('F10');
  await app.waitText('GST Summary');
  await app.sleep(1);
  // 12% slab taxable 80.00
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"GST Summary")]//*[contains(normalize-space(.),"80.00")]');
  // 12% slab CGST/SGST 4.80 each
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"GST Summary")]//*[contains(normalize-space(.),"4.80")]');
  // Total taxable 120.00 = bill footer
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"GST Summary")]//*[contains(normalize-space(.),"120.00")]');
  // Total CGST = SGST = 5.80 (4.80 + 1.00)
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"GST Summary")]//*[contains(normalize-space(.),"5.80")]');
  await app.screenshot('TC_CPUR_069');
  // Close the GST Summary without saving
  await app.press('Escape');
  await app.sleep(2);
  // Esc Close the unsaved purchase
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.waitText('without saving');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Close the party list of the next new bill
  await app.press('Escape');
  await app.sleep(1);
  // Esc Close the empty bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(2);
});
