// TC_SALE_047: Delete Sale Challan
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-004 (Stock row 5)
//   - Group: Stock effect
//   - Manual steps: Delete a saved Challan
//   - Needs: any trade
//   - Setting: Sale Challan = Yes (set for this case, left Yes)
//   - Rewritten 2026-11-23: fixed stock figures replaced by read value + the expected change (other tests keep selling/buying the same QA items).
// Expected:
//   - Stock is restored back to original
// Destructive: yes
// spec-hash: 17175292f49ec530
import { test, expect } from '../../lib/fixtures';

test('Delete Sale Challan → in QA Automobile → set Sale Challan = Yes → save → Stock is restored back to original', { tag: ['@TC_SALE_047', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_047', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Automobile', { preconds: ['Sale Challan = Yes'] });
  // Precondition: Sale Challan = Yes
  await app.ensureSetting('Sale Challan = Yes', { optionalEnv: true });
  await app.ensureSetting('Sale Challan = Yes');
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.sleep(3);
  // Read the stock now (was: Stock before: 99; the figure drifts as other tests run)
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="Opening"]', 'stock_0_0', { note: 'Read the stock now (was: Stock before: 99; the figure drifts as other tests run)' });
  // New sale challan (Alt+C)
  await app.press('Alt+C');
  await app.waitText('Select Party');
  await app.sleep(4);
  // Cash Account
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Open the item list on line 1
  await app.press('Space', { note: 'Open the item list on line 1' });
  await app.sleep(2);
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
  // Search QA_Item_GST12
  await app.press('2');
  await app.sleep(2);
  // Pick it from the item list
  await app.press('Enter', { note: 'Pick it from the item list' });
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Qty 1
  await app.press('1');
  await app.sleep(1);
  await app.press('Enter');
  await app.sleep(2);
  // Rate 100
  await app.press('Enter');
  await app.sleep(2);
  // Disc 0
  await app.press('Enter');
  await app.sleep(2);
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(.,"100.00")]');
  // Save the challan
  await app.press('F10');
  // Saved; print popup opens
  await app.waitText('Select Format');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  // Close the next empty challan
  await app.closeForm();
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.sleep(3);
  // Read the stock again (Challan of 1 reduces stock to 98)
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="Opening"]', 'stock_0_1', { note: 'Read the stock again (Challan of 1 reduces stock to 98)' });
  // Stock moved by -1 as the case expects (was: Challan of 1 reduces stock to 98)
  await app.assertSame('{ctx.stock_0_0} - 1', '{ctx.stock_0_1}', { note: 'Stock moved by -1 as the case expects (was: Challan of 1 reduces stock to 98)' });
  // Dashboard (Alt+H)
  await app.press('Alt+H');
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(1);
  // Sale > Challan (list)
  await app.click('xpath=//a[starts-with(@id,"menu-2-1-") and @title="Challan"]');
  await app.waitText('Sale Challan List');
  await app.sleep(2);
  // Row menu of the challan
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="entryNo" and starts-with(normalize-space(),"CH")]])[1]//button[contains(@class,"mksBtn") and not(contains(@class,"edit")) and not(contains(@class,"print"))]');
  await app.sleep(2);
  // Delete
  await app.click('xpath=//*[normalize-space()="Delete" and not(*[normalize-space()="Delete"])]', { insideModal: true });
  // App asks: Do you want to delete this Challan No.?
  await app.waitText('Do you want to delete this');
  // Yes, delete
  await app.clickText('Yes', { insideModal: true });
  await app.sleep(4);
  // Item list (Alt+I)
  await app.press('Alt+I');
  await app.waitText('Item List');
  await app.sleep(3);
  // Read the stock again (Stock restored to 99 after deleting the challan)
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="Product" and normalize-space()="QA_Item_GST12"]]//div[@col-id="Opening"]', 'stock_0_2', { note: 'Read the stock again (Stock restored to 99 after deleting the challan)' });
  // Stock moved by +0 as the case expects (was: Stock restored to 99 after deleting the challan)
  await app.assertSame('{ctx.stock_0_0} + 0', '{ctx.stock_0_2}', { note: 'Stock moved by +0 as the case expects (was: Stock restored to 99 after deleting the challan)' });
  await app.screenshot('TC_SALE_047_8808');
});
