// TC_COTH_183: Daily flow 12: deleting a sale bill restores stock and removes ledger, outstanding and GSTR-1 entries
// Source YAML: test-cases/trades/common_other_e2e.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:all, e2e, delete, passed
// Preconditions:
//   - Data: unpaid test sale bill of 2 qty
//   - Manual steps: delete the bill; check Stock Summary, customer ledger, Outstanding, GSTR-1, billing-window party balance
//   - KB: jira MBC-2192, MBC-2377 (balance not removed from ledger after delete)
//   - Rewritten 2026-11-23: fixed stock figures replaced by read value + the expected change (other tests keep selling/buying the same QA items).
// Expected:
//   - Deleting the bill restores the stock, removes it from GSTR-1, and the party balance shown in a new bill no longer includes it
// Destructive: yes
// spec-hash: f28f666793a4edc6
import { test, expect } from '../../lib/fixtures';

test('Daily flow 12: deleting a sale bill restores stock and removes ledger, outstand… → in QA GST Automobile → save → Deleting the bill restores the stock, removes it from GSTR-1, and the…', { tag: ['@TC_COTH_183', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_183', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Automobile');
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.fill('input[placeholder="Search here.."]', 'QA_Item_GST28');
  await app.sleep(2.5);
  // Read the stock now (was: Stock before: 50.00; the figure drifts as other tests run)
  await app.readValue('xpath=//div[@col-id="Opening"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Item_GST28"]]/@row-index]]', 'stock_0_0', { note: 'Read the stock now (was: Stock before: 50.00; the figure drifts as other tests run)' });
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
  // Type QA_Item_GST28 (opens the item list)
  await app.press('Q', { note: 'Type QA_Item_GST28 (opens the item list)' });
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
  await app.press('2');
  await app.press('8');
  await app.sleep(1.5);
  // List filtered: the item is the first row
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST28"]');
  // Take the item
  await app.press('Enter');
  await app.sleep(3);
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+A');
  // Qty 2
  await app.press('2');
  await app.press('Enter');
  await app.sleep(1);
  // Rate
  await app.press('Enter');
  await app.sleep(1);
  // Disc %: next line
  await app.press('Enter');
  await app.sleep(1.5);
  // Unpaid bill 2 x 50 + 28% = 128.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 128.00"]');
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
  await app.press('Alt+I');
  // Leave the new empty bill
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  await app.waitText('Item List');
  await app.fill('input[placeholder="Search here.."]', 'QA_Item_GST28');
  await app.sleep(2.5);
  // Read the stock again (After the bill: 48.00)
  await app.readValue('xpath=//div[@col-id="Opening"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Item_GST28"]]/@row-index]]', 'stock_0_1', { note: 'Read the stock again (After the bill: 48.00)' });
  // Stock moved by -2 as the case expects (was: After the bill: 48.00)
  await app.assertSame('{ctx.stock_0_0} - 2', '{ctx.stock_0_1}', { note: 'Stock moved by -2 as the case expects (was: After the bill: 48.00)' });
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open GSTR-1
  await app.clickText('GSTR-1', { exact: true });
  await app.waitText('B2B Invoices');
  // Period (Alt+D)
  await app.press('Alt+D');
  await app.waitText('Date Filter');
  await app.fill('input#fromDateFilter', '{today}', { insideModal: true });
  await app.fill('input#toDateFilter', '{today}', { insideModal: true });
  // Period = today
  await app.click('#btn-Ok', { insideModal: true });
  await app.sleep(3);
  // Select the B2C(Small) row
  await app.click('xpath=//div[contains(@class,"ag-row")]//div[@col-id="Particulars"][contains(.,"B2C(Small)")]', { note: 'Select the B2C(Small) row' });
  // Enter: bill-wise details of B2C(Small)
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Receiver Name');
  // Bill in GSTR-1 B2C(Small)
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Party_Debtor"]][.//div[normalize-space()="128.00"]]');
  await app.press('Escape');
  await app.sleep(1);
  // Sale bill list
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  await app.sleep(3);
  // Select the 128.00 bill
  await app.click('xpath=//div[contains(@class,"ag-row")]//div[@col-id="totaliteminvoice"][contains(.,"128.00")]', { note: 'Select the 128.00 bill' });
  // Delete key on that row
  await app.press('Delete', { target: 'xpath=//div[contains(@class,"ag-row")]//div[@col-id="totaliteminvoice"][contains(.,"128.00")]' });
  await app.waitText('Do you want to delete this');
  // The bill being deleted is the 128.00 one
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][normalize-space(translate(.," "," "))="Invoice Value : 128.00"]');
  // Yes, delete
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(4);
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.fill('input[placeholder="Search here.."]', 'QA_Item_GST28');
  await app.sleep(2.5);
  // Read the stock again (After the delete: stock back to 50.00)
  await app.readValue('xpath=//div[@col-id="Opening"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Item_GST28"]]/@row-index]]', 'stock_0_2', { note: 'Read the stock again (After the delete: stock back to 50.00)' });
  // Stock moved by +0 as the case expects (was: After the delete: stock back to 50.00)
  await app.assertSame('{ctx.stock_0_0} + 0', '{ctx.stock_0_2}', { note: 'Stock moved by +0 as the case expects (was: After the delete: stock back to 50.00)' });
  // Item list (any screen with the side menu open)
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Side menu: Report
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]');
  // Statutory Report tab
  await app.clickText('Statutory Report');
  // Open GSTR-1
  await app.clickText('GSTR-1', { exact: true });
  await app.waitText('B2B Invoices');
  // Period (Alt+D)
  await app.press('Alt+D');
  await app.waitText('Date Filter');
  await app.fill('input#fromDateFilter', '{today}', { insideModal: true });
  await app.fill('input#toDateFilter', '{today}', { insideModal: true });
  // Period = today
  await app.click('#btn-Ok', { insideModal: true });
  await app.sleep(3);
  // Select the B2C(Small) row
  await app.click('xpath=//div[contains(@class,"ag-row")]//div[@col-id="Particulars"][contains(.,"B2C(Small)")]', { note: 'Select the B2C(Small) row' });
  // Enter: bill-wise details of B2C(Small)
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Receiver Name');
  // Bill gone from GSTR-1
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-row")][.//div[normalize-space()="QA_Party_Debtor"]][.//div[normalize-space()="128.00"]]');
  await app.press('Escape');
  await app.sleep(1);
  // New sale bill (Alt+N)
  await app.press('Alt+N');
  // Party list opens
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  // Party list balance does not include the deleted 128.00
  await app.assertNotVisible('xpath=//ngb-modal-window//div[contains(.,"128.00 Dr")]', { note: 'Party list balance does not include the deleted 128.00' });
  await app.screenshot('TC_COTH_183');
  await app.press('Escape');
});
