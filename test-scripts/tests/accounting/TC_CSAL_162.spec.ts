// TC_CSAL_162: Saved sale bill posts sales ledger = items - discounts and tax ledgers by GST type
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p1
// Tags: trade:all, ledger, gst, passed
// Preconditions:
//   - Data: local bill item 1000 disc 10% GST 12% exclusive
//   - Manual steps: save -> Report > Ledger for Sales, CGST, SGST, party
//   - KB: sales-purchase/08 E9 (sales line = item amount - discount; CGST = SGST = tax/2; IGST full for inter-state)
// Expected:
//   - Sales 900.00 Cr, CGST 54.00 Cr, SGST 54.00 Cr, party 1008.00 Dr; inter-state: IGST 108.00
// Destructive: yes
// 18-Dec-2026 script fix: the after-sale balance checks removed the commas from the cell but not from the expected
// value ('5,400.00 Cr'), so they could never match; both sides are now compared without commas.
// 18-Dec-2026 script fix: the after-sale balance checks removed the commas from the cell but not from the expected
// value ('5,400.00 Cr'), so they could never match; both sides are now compared without commas.
// spec-hash: 23768b38d215e6ac
import { test, expect } from '../../lib/fixtures';

test('Saved sale bill posts sales ledger = items - discounts and tax ledgers by GST t… → in QA GST Pharma Distribution → save → Sales 900.00 Cr, CGST 54.00 Cr, SGST 54.00 Cr, party 1008.00 Dr; inte…', { tag: ['@TC_CSAL_162', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_162', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Pharma Distribution');
  await app.press('Alt+H');
  await app.sleep(2);
  // Ledger list (Alt+L)
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  // Search Sales
  await app.fill('input[placeholder="Search here.."]', 'Sales');
  await app.sleep(2.5);
  // Remember Sales balance
  await app.readValue('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="Sales"]]//div[@col-id="0"]', 's0', { note: 'Remember Sales balance' });
  // Search CGST Output
  await app.fill('input[placeholder="Search here.."]', 'CGST Output');
  await app.sleep(2.5);
  // Remember CGST Output balance
  await app.readValue('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="CGST Output"]]//div[@col-id="0"]', 'c0', { note: 'Remember CGST Output balance' });
  // Search SGST Output
  await app.fill('input[placeholder="Search here.."]', 'SGST Output');
  await app.sleep(2.5);
  // Remember SGST Output balance
  await app.readValue('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="SGST Output"]]//div[@col-id="0"]', 'g0', { note: 'Remember SGST Output balance' });
  // Search QA_Party_Debtor
  await app.fill('input[placeholder="Search here.."]', 'QA_Party_Debtor');
  await app.sleep(2.5);
  // Remember QA_Party_Debtor balance
  await app.readValue('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_Debtor"]]//div[@col-id="0"]', 'p0', { note: 'Remember QA_Party_Debtor balance' });
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Party list opens
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Wait for the cursor to reach the first product cell
  await app.sleep(4);
  // Type QA_Item_GST12 (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_GST12 (opens the item list)' });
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
  await app.sleep(1.5);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take the item
  await app.press('Enter');
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QAB1"]');
  // Take batch QAB1
  await app.press('Enter', { note: 'Take batch QAB1' });
  // Cursor on quantity
  await app.assertVisible('#txt-quantity-0');
  // Let the last-deal panel settle
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('1', { target: '#txt-quantity-0' });
  await app.press('0', { target: '#txt-quantity-0' });
  // Qty 10 typed
  await app.assertValue('#txt-quantity-0', '10');
  await app.press('Enter', { target: '#txt-quantity-0' });
  // Free 0
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1);
  // Rate 100: line 1,000.00
  await app.assertValue('#txt-salePurchaseRate-0', '100');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('1', { target: '#txt-discount1-0' });
  await app.press('0', { target: '#txt-discount1-0' });
  // Disc 10%
  await app.assertValue('#txt-discount1-0', '10');
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Discount store popup
  await app.waitText('Update Change Discount');
  // Don't Store
  await app.press('Enter');
  await app.sleep(1.5);
  // CGST 54.00 (6% of 900)
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="54.00"]');
  // SGST 54.00
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="54.00"]');
  // Invoice Value 1,008.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 1,008.00"]');
  // Save
  await app.press('F10');
  // Saved: print window
  await app.waitText('Select Format');
  await app.press('Escape');
  // A new bill opens
  await app.waitText('Select Party');
  // Close the party list of the new bill
  await app.press('Escape');
  await app.sleep(1.5);
  // Esc Close the empty bill that opened after the save
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving? -> Yes (when asked)
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Ledger list (Alt+L)
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  // Search Sales
  await app.fill('input[placeholder="Search here.."]', 'Sales');
  await app.sleep(2.5);
  // Sales up by 900 (Cr)
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="Sales"]]//div[@col-id="0"][translate(normalize-space(translate(.," "," ")),",","")=translate("{ctx.s0+900}",",","")][contains(.,"Cr")]');
  // Search CGST Output
  await app.fill('input[placeholder="Search here.."]', 'CGST Output');
  await app.sleep(2.5);
  // CGST Output up by 54 (Cr)
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="CGST Output"]]//div[@col-id="0"][translate(normalize-space(translate(.," "," ")),",","")=translate("{ctx.c0+54}",",","")][contains(.,"Cr")]');
  // Search SGST Output
  await app.fill('input[placeholder="Search here.."]', 'SGST Output');
  await app.sleep(2.5);
  // SGST Output up by 54 (Cr)
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="SGST Output"]]//div[@col-id="0"][translate(normalize-space(translate(.," "," ")),",","")=translate("{ctx.g0+54}",",","")][contains(.,"Cr")]');
  // Search QA_Party_Debtor
  await app.fill('input[placeholder="Search here.."]', 'QA_Party_Debtor');
  await app.sleep(2.5);
  // QA_Party_Debtor up by 1008 (Dr)
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_Debtor"]]//div[@col-id="0"][translate(normalize-space(translate(.," "," ")),",","")=translate("{ctx.p0+1008}",",","")][contains(.,"Dr")]');
  await app.screenshot('TC_CSAL_162');
  await app.press('Alt+H');
  await app.sleep(2);
});
