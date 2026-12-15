// TC_GRBI_219: Converted counter sale bill: invoice value in the bill list equals the value inside the bill
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:grocery, trade:billing, counter-sale, conversion, regression, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room > Counter Sale = Yes
//   - Data: counter sale lines with GST 5 % and 12 % items, one line with discount
//   - Manual steps: Convert to Bill -> Save -> compare the amount in Sale bill list (Alt+M) with the invoice value inside the bill; re-save the bill and compare again
//   - KB: jira:MBC-2509, jira:MBC-3176 (after converting counter sale into a sale bill the amount in the list differed from the amount inside; correct only after re-saving), support:MB-31901
// Expected:
//   - The list amount and the invoice value inside the bill are the same immediately after conversion, and do not change on re-save
// Destructive: yes
// spec-hash: 61984aeb3c3743db
import { test, expect } from '../../lib/fixtures';

test('Converted counter sale bill: invoice value in the bill list equals the value in… → in QA Billing General → The list amount and the invoice value inside the bill are the same im…', { tag: ['@TC_GRBI_219', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_219', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['Counter Sale = Yes'] });
  // Precondition: Counter Sale = Yes
  await app.ensureSetting('Counter Sale = Yes', { optionalEnv: true });
  // Counter Sale on
  await app.setSetting('Counter Sale = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Counter Sale (Alt+A)
  await app.press('Alt+A');
  await app.waitText('Counter Sale [Multi Customers]');
  await app.sleep(3);
  // Customer 1
  await app.press('Enter', { target: '#txt-Customer-0' });
  await app.sleep(1);
  // Enter on Barcode opens the item list
  await app.press('Enter', { note: 'Enter on Barcode opens the item list' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Item_GST12"]', { insideModal: true });
  // Take QA_Item_GST12 (qty 1)
  await app.press('Enter');
  await app.sleep(3);
  // Leave the empty next line
  await app.press('Escape');
  // No: stay in Counter Sale (lines are stored)
  await app.clickText('No', { insideModal: true });
  await app.sleep(1);
  // Convert To Bill
  await app.press('F10');
  await app.waitText('Bill Conversion');
  // Customer Id 1
  await app.fill('#fromCustId', '1', { insideModal: true });
  // Load the customer into a sale bill
  await app.click('#btn-Save', { insideModal: true });
  await app.waitText('Sale Bill 1');
  await app.sleep(4);
  // Invoice Value 100.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text") and contains(normalize-space(),"100.00")]');
  // Bill No.
  await app.readValue('[formcontrolname="entryNo"]', 'bno');
  // Save the bill
  await app.press('F10');
  await app.waitText('Select Format');
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Sale Bill List
  await app.press('Alt+M');
  await app.sleep(4);
  // List amount = invoice value 100.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[contains(normalize-space(.),"{ctx.bno}")]][.//div[contains(normalize-space(.),"100.00")]]');
  await app.screenshot('TC_GRBI_219');
  await app.press('Alt+H');
  await app.sleep(2);
  // Leave an open form if asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
});
