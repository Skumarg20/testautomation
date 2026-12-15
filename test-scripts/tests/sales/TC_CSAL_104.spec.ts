// TC_CSAL_104: Create Sale Return Credit Note against a party's bill
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, sale-return, positive, app_defect
// Preconditions:
//   - Data: QA_ sale bill for QA_Party1 with QA_Item1 qty 5
//   - Manual steps: Sale > Return (+) -> date -> party -> select bill/items -> qty 2 -> Save
//   - KB: careportal:300889
//   - Data made by the steps: QA_Party_Debtor bill QA_Item_GST12 qty 5 @ 101 (566.00), then the credit note returns 2 of it
// Expected:
//   - 'Sale Return Credit Note' saved with CN number; QA_Item1 stock +2; party balance reduced by return value incl. tax
// Known issue: yes
// Destructive: yes
// spec-hash: d6d459d7c898a5df
import { test, expect } from '../../lib/fixtures';

test('Create Sale Return Credit Note against a party\'s bill → in QA GST Computer Hardware → pick QA_Party_Debtor → save → \'Sale Return Credit Note\' saved with CN number; QA_Item1 stock +2; pa…', { tag: ['@TC_CSAL_104', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_104', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA GST Computer Hardware', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(3);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.fill('input[placeholder="Search here.."]', 'QA_Party_Debtor');
  await app.sleep(3);
  // Party balance before
  await app.readValue('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_Debtor"]]//div[@col-id="0"]', 'bal0', { note: 'Party balance before' });
  await app.press('Alt+h');
  await app.sleep(3);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(3);
  // QA_Item_GST12 stock before
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]]//div[@col-id="Opening"]', 'stk0', { note: 'QA_Item_GST12 stock before' });
  await app.press('Alt+h');
  await app.sleep(3);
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
  // Type QA_Item_GST12 (the item list opens and filters)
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
  await app.sleep(4);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Click the item row (focus can sit on the search-type box)
  await app.click('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  // Take QA_Item_GST12
  await app.press('Enter');
  // A Last Deal box may show the party's earlier rates
  await app.sleep(2);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Qty 5
  await app.press('5');
  await app.press('Enter');
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.sleep(1);
  await app.press('Control+a');
  // Rate 101
  await app.press('1');
  await app.press('0');
  await app.press('1');
  await app.press('Enter');
  await app.assertVisible('#txt-discount1-0');
  await app.sleep(1);
  // Next line
  await app.press('Enter');
  await app.assertVisible('#txt-itemLinkID-1');
  await app.sleep(1);
  // 5 x 101 = 505 + 12% = 565.60
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")][contains(normalize-space(.),"565.60")] | //div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(normalize-space(.),"565.60")]');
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
  await app.press('Alt+h');
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Return
  await app.fill('input[placeholder="Type to search"]', 'Return', { insideModal: true });
  await app.sleep(2);
  // Open Sale / Return
  await app.click('xpath=//p[normalize-space()="Sale / Return"]', { insideModal: true });
  await app.waitText('Create/F2');
  await app.sleep(2);
  // F2: new Sale Return Credit Note
  await app.press('F2');
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  // Bill Details: Single, the party's latest bill
  await app.waitText('Returns of Bills');
  await app.sleep(1);
  // The bill just saved (565.60 rounded to 566.00)
  await app.assertValue('#txttotaliteminvoice', '566.00');
  await app.readValue('#txtbillNo', 'bill');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.waitText('Loading Bills');
  await app.sleep(2);
  await app.assertText('Bill No. : {ctx.bill}');
  // Tick QA_Item_GST12
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//span[@ref="eValue"][normalize-space()="QA_Item_GST12"]]//span[contains(@class,"ag-icon-checkbox-unchecked")][not(contains(@class,"ag-hidden"))]', { optional: true, insideModal: true });
  // QA_Item_GST12 ticked
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//span[@ref="eValue"][normalize-space()="QA_Item_GST12"]]//span[contains(@class,"ag-icon-checkbox-checked")][not(contains(@class,"ag-hidden"))]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(4);
  // Item loaded with the bill qty 5
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID"][contains(.,"QA_Item_GST12")]]//div[@col-id="quantity"][contains(.,"5.000")]');
  // Qty cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]');
  await app.sleep(1);
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+a');
  // Return qty 2
  await app.press('2');
  await app.press('Enter');
  await app.sleep(2);
  // 2 x 101 = 202 + 12% = 226.24
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")][contains(normalize-space(.),"226.24")] | //div[contains(@class,"bill-value-text")][contains(.,"Invoice Value")]/../following-sibling::div[contains(normalize-space(.),"226.24")]');
  // Tax Info CGST 12.120
  await app.assertVisible('xpath=//div[normalize-space(text())="CGST"]/following-sibling::div[1][contains(normalize-space(.),"12.120")]');
  await app.readValue('xpath=//label[normalize-space()="Cr. Note"]/following::input[1]', 'cn', { optional: true });
  // F10 saves the credit note
  await app.press('F10');
  // Print window = Sale Return Credit Note saved
  await app.waitText('Select Format');
  await app.screenshot('TC_CSAL_104');
  // Close the print window
  await app.press('Escape');
  await app.sleep(4);
  // Close the party list of the next note
  await app.press('Escape');
  await app.sleep(1);
  // Esc Close the empty note
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(3);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.fill('input[placeholder="Search here.."]', 'QA_Party_Debtor');
  await app.sleep(3);
  // Balance = before + bill 566.00 - return 226.00 (226.24 rounded) = before + 340
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_Debtor"]]//div[@col-id="0"][contains(normalize-space(.),"{ctx.bal0+340}")]', { note: 'Balance = before + bill 566.00 - return 226.00 (226.24 rounded) = before + 340' });
  await app.press('Alt+h');
  await app.sleep(3);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(3);
  // Credit note puts the 2 returned back: stock = before - 5 + 2
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]]//div[@col-id="Opening"][contains(normalize-space(.),"{ctx.stk0-3}")]', { note: 'Credit note puts the 2 returned back: stock = before - 5 + 2' });
  await app.press('Alt+h');
  await app.sleep(2);
});
