// TC_SALE_358: Invoice value in list, ledger balance of party, and GSTR-1 reconcile
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:garment, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/sales-invoice.md SI-28 (LIVE (568 Dr matches the 568.00 bill))
// Expected:
//   - Party ledger balance moves by the invoice value of the saved bill (Dr); the bill list shows the same invoice value
// Destructive: yes
// spec-hash: 442ffc650fe0ab45
import { test, expect } from '../../lib/fixtures';

test('Invoice value in list, ledger balance of party, and GSTR-1 reconcile → in QA GST Garment → pick QA_Party_Debtor → save → Party ledger balance moves by the invoice value of the saved bill (Dr…', { tag: ['@TC_SALE_358', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_358', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Garment', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  // Search the party
  await app.fill('input[placeholder="Search here.."]', 'QA_Party_Debtor');
  await app.sleep(3);
  // Party balance before (Dr)
  await app.readValue('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_Debtor"]]//div[@col-id="0"]', 'bal', { note: 'Party balance before (Dr)' });
  // Debit balance
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_Debtor"]]//div[@col-id="0"][contains(.,"Dr")]', { note: 'Debit balance' });
  await app.press('Alt+h');
  await app.sleep(2);
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // Party list (Ask Party in Retail Billing = Ask)
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Cursor on the first Product cell
  await app.sleep(3);
  // Click the first Barcode cell (closes the item list if it opened by itself)
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.sleep(1);
  // Enter on the empty Barcode cell opens Select Item
  await app.press('Enter', { note: 'Enter on the empty Barcode cell opens Select Item' });
  await app.waitText('Select Item');
  await app.sleep(1);
  // Type QA_Item_GST12 in the item search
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
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take QA_Item_GST12
  await app.press('Enter');
  // A Last Deal box may show the party's earlier rates
  await app.sleep(2);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 4
  await app.press('4');
  await app.press('Enter');
  // Free qty: none
  await app.assertVisible('#txt-free-0');
  await app.sleep(1);
  await app.press('Enter');
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Rate 100
  await app.press('1');
  await app.press('0');
  await app.press('0');
  await app.press('Enter');
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  await app.assertVisible('#txt-tmp_barcode-1');
  await app.sleep(1);
  // 4 x 100 + 12% = 448.00
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"448.00")]');
  // Save (first F10 goes to the customer field)
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  // Print window = bill saved
  await app.waitText('Select Format');
  // Close the print window
  await app.press('Escape');
  await app.sleep(4);
  // Close the party list of the next new bill
  await app.press('Escape');
  await app.sleep(1);
  // Esc Close the empty bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(2);
  // Sale bill list (today)
  await app.press('Alt+m');
  await app.waitText('Sale Bill List');
  await app.sleep(3);
  // List shows the bill with invoice value 448.00
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Party_Debtor"]][.//div[contains(normalize-space(.),"448.00")]]');
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  // Search the party
  await app.fill('input[placeholder="Search here.."]', 'QA_Party_Debtor');
  await app.sleep(3);
  // Party balance moved by the invoice value: before + 448.00 Dr
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_Debtor"]]//div[@col-id="0"][contains(translate(normalize-space(.),",",""),"{ctx.bal+448}")]', { note: 'Party balance moved by the invoice value: before + 448.00 Dr' });
  await app.screenshot('TC_SALE_358');
  await app.press('Alt+h');
  await app.sleep(2);
});
