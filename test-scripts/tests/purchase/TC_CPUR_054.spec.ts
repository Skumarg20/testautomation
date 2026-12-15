// TC_CPUR_054: Freight added as an Additional Ledger raises the purchase bill value
// Source: Downloads/Ten Points Test Cases (2).xlsx, sheet "14-12-2026" (reviewed; Validated Manual Test Steps applied). Verdict: Review - usable
// Old source YAML: test-cases/trades/common_purchase_stock.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p1
// Tags: trade:all, calculation, charges, passed
// Preconditions:
//   - Data: freight ledger (e.g. Freight - Inward under Direct Expenses)
//   - Manual steps: purchase bill goods 1,000 -> Tab to Additional Details -> Spacebar -> select freight ledger -> amount 100 -> Save
//   - KB: careportal:296616#0, e2e_scripts/scenarios/purchase.md (footer Additional Details ledgerLinkID / percentage / amount)
//   - Data: ledger Freight - Inward (exists in the company)
// Expected:
//   - Bill value = goods value + tax + 100 freight; the freight ledger is debited 100 in the bill posting
// Destructive: yes
// spec-hash: 60ebc1931a4cf52a
import { test, expect } from '../../lib/fixtures';

test('Freight as an Additional Ledger raises the purchase bill value → QA GST Mobile Trade → Ledger list: Freight - Inward balance before → Alt+P → QA_Supplier_Reg → Start Manual Entry → QA_Item_GST12 Qty 10, Rate 100 → Additional Details: Spacebar → Freight - Inward → amount 100 → CGST 60, SGST 60, Invoice Value 1,220.00 → save → Freight - Inward debited by 100', { tag: ['@TC_CPUR_054', '@p1', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_054', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Mobile Trade');
  await app.press('Escape', { optional: true });
  // Close any open bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Ledger list (Alt+L)
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  // Search 'Freight'
  await app.fill('input[placeholder="Search here.."]', 'Freight');
  await app.sleep(2.5);
  await app.waitText('Freight - Inward');
  await app.sleep(2);
  // Freight - Inward balance before
  await app.readValue('xpath=//div[@col-id="0"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="Freight - Inward"]]/@row-index]]', 'fr', { note: 'Freight - Inward balance before' });
  await app.press('Alt+H');
  await app.sleep(2);
  // Purchase bill (Alt+P)
  await app.press('Alt+P');
  await app.waitText('Select Party');
  // QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  // Manual entry
  await app.clickText('Start Manual Entry', { insideModal: true });
  // Invoice No.
  await app.click('xpath=//input[starts-with(@id,"txtentryNo")]');
  await app.fill('xpath=//input[starts-with(@id,"txtentryNo")]', 'QAF{now}');
  await app.press('Enter');
  await app.press('Enter');
  await app.sleep(1);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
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
  // Item list filtered
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take the item
  await app.press('Enter');
  await app.sleep(2);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0:focus');
  await app.sleep(1);
  // Qty
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('1', { target: '#txt-quantity-0' });
  await app.press('0', { target: '#txt-quantity-0' });
  // Qty: 10 typed
  await app.assertValue('#txt-quantity-0', '10');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Free 0
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1);
  // Rate
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  // Rate: 100 typed
  await app.assertValue('#txt-salePurchaseRate-0', '100');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // Disc %: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Additional Details: empty line
  await app.click('xpath=(//div[@row-index="2"]//div[@col-id="ledgerLinkID"])[1]');
  await app.sleep(1);
  // Spacebar: expense ledgers
  await app.press('Space', { target: '#txt-ledgerLinkID-2' });
  await app.waitText('Select Expense');
  await app.sleep(1);
  // Freight - Inward
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="Freight - Inward"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1.5);
  // % (empty)
  await app.press('Enter', { target: '#txt-percentage-2' });
  await app.sleep(1);
  // Freight amount
  await app.press('Control+A', { target: '#txt-amount-2' });
  await app.press('1', { target: '#txt-amount-2' });
  await app.press('0', { target: '#txt-amount-2' });
  await app.press('0', { target: '#txt-amount-2' });
  // Freight amount: 100 typed
  await app.assertValue('#txt-amount-2', '100');
  await app.press('Enter', { target: '#txt-amount-2' });
  await app.sleep(2);
  // Tax on goods 1000: CGST 60
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="60.00"]');
  // Tax Info: SGST 60.00
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="60.00"]');
  // Invoice value = 1000 + 120 tax + 100 freight = 1,220.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(@class,"bill-value-text")][contains(.,"1,220.00")]');
  await app.screenshot('TC_CPUR_054_bill');
  // Save
  await app.press('F10');
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(1.5);
  // Save
  await app.press('Enter');
  // Live 15-Dec-2026 (QA GST Mobile Trade): no Bill Adjustment window came; the bill saved and the next bill's
  // 'Select Party' opened. Wait for either; save the adjustment only when it is shown.
  const adj = app.page.locator('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]');
  const next = app.page.locator('xpath=//ngb-modal-window[contains(.,"Select Party")]');
  for (let t = 0; t < 60 && !(await adj.count()) && !(await next.count()); t++) await app.sleep(0.5);
  await app.note(`After save: ${(await adj.count()) ? 'Bill Adjustment window' : (await next.count()) ? 'saved, next bill (Select Party)' : 'nothing'}`);
  // Save the bill adjustment (when shown)
  await app.click('xpath=//ngb-modal-window[contains(.,"Bill Adjustment")]//button[contains(normalize-space(),"Save")]', { insideModal: true, optional: true });
  await app.sleep(2);
  // Proceed (when asked)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  // Bill Details window (when shown): Save
  await app.click('xpath=//ngb-modal-window[contains(.,"Transport Detail")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(3);
  // Close the next bill party list (when shown)
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  // Esc Close the empty bill that opened after the save
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  // Exit without saving? -> Yes (when asked)
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Ledger list (Alt+L)
  await app.press('Alt+L');
  await app.waitText('Ledger Master');
  // Search 'Freight'
  await app.fill('input[placeholder="Search here.."]', 'Freight');
  await app.sleep(2.5);
  await app.waitText('Freight - Inward');
  await app.sleep(2);
  // Freight - Inward debited by 100
  await app.assertValue('xpath=//div[@col-id="0"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="Freight - Inward"]]/@row-index]]', '{ctx.fr+100}');
  await app.screenshot('TC_CPUR_054');
});
