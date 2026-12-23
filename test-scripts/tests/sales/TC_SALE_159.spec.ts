// TC_SALE_159: Counter Sale Billing Process Check Covered Counter Sale Real Time and Counter Sale To Bill Loading Process
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-085 (Sale checklist row 85)
//   - Group: GST and tax
//   - Needs: any trade
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
//   - Counter Sale screen reachable with Alt+A (Control Room Counter Sale shows No and cannot be switched to Yes in QA Garment; the screen opens anyway)
// Expected:
//   - Counter Sale entries for a customer number are stored as they are entered (real time)
//   - Convert To Bill with that Customer Id loads the entries into a new Sale Bill (Cash Account) with the same item, qty and amount, and the bill saves
// Destructive: yes
// spec-hash: 1d718118773f812c
import { test, expect } from '../../lib/fixtures';

test('Counter Sale Billing Process Check Covered Counter Sale Real Time and Counter S… → in QA Garment → pick QA_Item_GST5 → save → Counter Sale entries for a customer number are stored as they are ent…', { tag: ['@TC_SALE_159', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_159', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Counter Sale (Alt+A); it opens although Control Room shows Counter Sale = No
  await app.press('Alt+A');
  await app.waitText('Counter Sale [Multi Customers]');
  await app.sleep(3);
  // Cust 1 is offered on the first line
  await app.assertValue('#txt-Customer-0', '1');
  // Customer 1
  await app.press('Enter', { target: '#txt-Customer-0' });
  await app.sleep(1);
  // Enter on Barcode opens the item list
  await app.press('Enter', { note: 'Enter on Barcode opens the item list' });
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_GST5"]', { insideModal: true });
  // Take QA_Item_GST5 (qty 1 at 50)
  await app.press('Enter');
  await app.sleep(3);
  // Line saved in real time for customer 1: QA_Item_GST5, amount 50.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]]//div[@col-id="Amount" and contains(.,"50.00")]');
  // Leave the empty next line (app asks to exit without saving)
  await app.press('Escape');
  // No: stay in Counter Sale (the entered line is already stored)
  await app.clickText('No', { insideModal: true });
  await app.sleep(1);
  // Convert To Bill
  await app.press('F10');
  await app.waitText('Bill Conversion');
  // Customer Id 1
  await app.fill('#fromCustId', '1', { insideModal: true });
  // Save (load customer 1 into a sale bill)
  await app.click('#btn-Save', { insideModal: true });
  await app.waitText('Sale Bill 1');
  await app.sleep(4);
  // The counter sale line is loaded into the sale bill
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST5")]');
  // Invoice Value 50.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"50.00")]');
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  await app.screenshot('TC_SALE_159');
  // Save the bill
  await app.press('F10');
  // Saved: print popup
  await app.waitText('Select Format');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
});
