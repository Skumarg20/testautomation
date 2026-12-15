// TC_RPT_035: Reconcile with GST: tax ledgers (output CGST/SGST/IGST) show the invoice tax split
// Source YAML: test-cases/library/reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: reports   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/ledger-report.md LR-24 (UNVERIFIED)
//   - Group: J12 Ledger report
// Expected:
//   - CGST+SGST for intra-state, IGST for inter-state. Ledger names UNVERIFIED
// Destructive: yes
// spec-hash: cc350e42003245ad
import { test, expect } from '../../lib/fixtures';

test('Reconcile with GST: tax ledgers (output CGST/SGST/IGST) show the invoice tax sp… → in QA GST Mobile Trade → save → CGST+SGST for intra-state, IGST for inter-state. Ledger names UNVERIF…', { tag: ['@TC_RPT_035', '@p2', '@reports'] }, async ({ app }) => {
  app.meta({ id: 'TC_RPT_035', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Mobile Trade');
  await app.press('Alt+H');
  await app.sleep(2);
  // Ledger list (Alt+L)
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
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
  // Search IGST Output
  await app.fill('input[placeholder="Search here.."]', 'IGST Output');
  await app.sleep(2.5);
  // Remember IGST Output balance
  await app.readValue('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="IGST Output"]]//div[@col-id="0"]', 'i0', { note: 'Remember IGST Output balance' });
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
  await app.sleep(3);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Rate
  await app.press('Enter');
  await app.sleep(1);
  // Disc %: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Local bill: CGST 6.00
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="6.00"]');
  // Tax Info: SGST 6.00
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="6.00"]');
  // Invoice Value 112.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 112.00"]');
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
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Party list opens
  await app.waitText('Select Party');
  // Pick QA_Party_Interstate
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true, note: 'Pick QA_Party_Interstate' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Interstate');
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
  await app.sleep(3);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Rate
  await app.press('Enter');
  await app.sleep(1);
  // Disc %: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Inter-state bill: IGST 12.00
  await app.assertVisible('xpath=//div[normalize-space()="IGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="12.00"]');
  // Invoice Value 112.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 112.00"]');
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
  // Search CGST Output
  await app.fill('input[placeholder="Search here.."]', 'CGST Output');
  await app.sleep(2.5);
  // CGST Output up by 6 (Cr)
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="CGST Output"]]//div[@col-id="0"][translate(normalize-space(translate(.," "," ")),",","")="{ctx.c0+6}"][contains(.,"Cr")]');
  // Search SGST Output
  await app.fill('input[placeholder="Search here.."]', 'SGST Output');
  await app.sleep(2.5);
  // SGST Output up by 6 (Cr)
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="SGST Output"]]//div[@col-id="0"][translate(normalize-space(translate(.," "," ")),",","")="{ctx.g0+6}"][contains(.,"Cr")]');
  // Search IGST Output
  await app.fill('input[placeholder="Search here.."]', 'IGST Output');
  await app.sleep(2.5);
  // IGST Output up by 12 (Cr)
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="IGST Output"]]//div[@col-id="0"][translate(normalize-space(translate(.," "," ")),",","")="{ctx.i0+12}"][contains(.,"Cr")]');
  await app.screenshot('TC_RPT_035');
  await app.press('Alt+H');
  await app.sleep(2);
});
