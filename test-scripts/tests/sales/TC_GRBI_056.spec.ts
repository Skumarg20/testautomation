// TC_GRBI_056: Converting a purchase bill to a sale bill (3-dots) picks M.R.P when M.R.P is the default sale rate
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, mrp, regression, app_defect
// Preconditions:
//   - Settings: CR 4113 = M.R.P.
//   - Data: saved purchase bill for item M.R.P 100, purchase rate 80
//   - Manual steps: Purchase > Bill list -> 3 dots on the bill -> Convert to Sale Bill
//   - KB: jira:MBC-16636 / support:MB-37167 (fix: should pick MRP when MRP is default rate for sale)
//   - Data: the steps save a QA_ purchase (QA_Item_GST12, M.R.P 120, rate 80, Sale Rate 100) each run
//   - Setting: sale bill panel Default Billing Rate = M.R.P. (QA Grocery default)
// Expected:
//   - Sale bill rows have Rate = 100.00 (M.R.P), not 80.00
// Known issue: yes
// Destructive: yes
// spec-hash: cea402c5af223f4b
import { test, expect } from '../../lib/fixtures';

test('Converting a purchase bill to a sale bill (3-dots) picks M.R.P when M.R.P is th… → in QA Grocery → pick QA_Supplier → pick QA_Item_GST12 → save → Sale bill rows have Rate = 100.00 (M.R.P), not 80.00', { tag: ['@TC_GRBI_056', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_056', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA Grocery', { preconds: ['CR 4113 = M.R.P', 'sale bill panel Default Billing Rate = M.R.P'] });
  // Precondition: CR 4113 = M.R.P
  await app.ensureSetting('CR 4113 = M.R.P', { optionalEnv: true });
  // Precondition: sale bill panel Default Billing Rate = M.R.P
  await app.ensureSetting('sale bill panel Default Billing Rate = M.R.P', { optionalEnv: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Side menu Sale icon (so the Purchase group opens fresh)
  await app.click('xpath=//a[@id="menu112725066"]');
  await app.sleep(1);
  // Side menu Purchase icon
  await app.click('xpath=//a[@id="menu146058447"]');
  await app.sleep(1);
  // Purchase > Bill (+) (open_screen purchase_bill opened a sale bill in this session)
  await app.click('xpath=//a[@title="Bill" and starts-with(@id,"menu-3-")]/following-sibling::a[contains(@class,"addLInks")]');
  await app.waitText('Select Party');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2);
  // Supplier QA_Supplier
  await app.press('Enter', { target: 'xpath=//ngb-modal-window//input[@id="SearchBox"]' });
  await app.sleep(2);
  // Enter manually (the import choice pops up on a new purchase)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Supplier invoice no. (unique per run)
  await app.fill('[formcontrolname="entryNo"]', '{{batch_no}}');
  await app.readValue('[formcontrolname="entryNo"]', 'inv');
  await app.press('Enter', { target: '[formcontrolname="entryNo"]' });
  await app.sleep(1);
  // Invoice Date
  await app.press('Enter');
  await app.sleep(1);
  // Store -> Product
  await app.press('Enter');
  await app.sleep(1);
  // Cursor in Product
  await app.assertVisible('#txt-itemLinkID-0:focus');
  // Item QA_Item_GST12
  await app.fill('#txt-itemLinkID-0', 'QA_Item_GST12');
  await app.sleep(2.5);
  await app.press('Enter', { target: '#txt-itemLinkID-0' });
  await app.sleep(2);
  // M.R.P cell
  await app.assertVisible('#txt-batchLinkID-0:focus');
  // M.R.P 120 offered (existing M.R.P lot)
  await app.assertValue('#txt-batchLinkID-0', '120');
  // Take M.R.P 120
  await app.press('Enter', { target: '#txt-batchLinkID-0' });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 2
  await app.press('2', { target: '#txt-quantity-0' });
  await app.sleep(0.5);
  await app.assertValue('#txt-quantity-0', '2');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-free-0' });
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  await app.press('8', { target: '#txt-salePurchaseRate-0' });
  // Purchase rate 80
  await app.press('0', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.5);
  await app.assertValue('#txt-salePurchaseRate-0', '80');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.waitText('M.R.P Details');
  await app.sleep(1);
  // M.R.P Details: Enter on Sale Rate closes it
  await app.press('Enter', { target: '#txtratea' });
  await app.sleep(1.5);
  // Line done, cursor on row 2
  await app.assertVisible('#txt-itemLinkID-1:focus');
  // Save
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  await app.sleep(2);
  // Save button
  await app.click('xpath=//button[starts-with(@id,"btnSave")]');
  await app.sleep(2.5);
  // Bill Value -> save
  await app.press('Enter');
  // Saved; Bill Adjustment window
  await app.waitText('Bill Adjustment');
  await app.press('Escape');
  await app.sleep(2);
  // Leave the next blank purchase
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Side menu Sale icon
  await app.click('xpath=//a[@id="menu112725066"]');
  await app.sleep(1);
  // Side menu Purchase icon
  await app.click('xpath=//a[@id="menu146058447"]');
  await app.sleep(1);
  // Purchase > Bill list
  await app.click('xpath=//a[@title="Bill" and starts-with(@id,"menu-3-")]');
  await app.waitText('Purchase Bill List');
  await app.sleep(3);
  // Focus the new purchase row
  await app.click('xpath=//div[@role="row" and .//div[@col-id][normalize-space()="{ctx.inv}"]]//div[@col-id="partyBillNo"]');
  // The focused row is our purchase (amount 160.00)
  await app.assertVisible('xpath=//div[@role="row" and contains(@class,"ag-row-focus") or contains(@class,"ag-row-selected")][.//div[normalize-space()="{ctx.inv}"]]');
  // Three dots
  await app.click('xpath=(//div[@role="row" and .//div[@col-id][normalize-space()="{ctx.inv}"]]//button[contains(@class,"mksBtn")])[last()]');
  await app.sleep(1);
  // Convert To Sale-Bill
  await app.click('xpath=//div[@role="row" and .//div[@col-id][normalize-space()="{ctx.inv}"]]//a[contains(@class,"dropdown-item") and normalize-space()="Convert To Sale-Bill"]');
  await app.waitText('Invoice Value');
  await app.sleep(5);
  // Sale bill made from the purchase
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Advance Setting', { insideModal: true });
  // Default Billing Rate = M.R.P.
  await app.assertValue('#DefaultBillingRate', 'M.R.P.');
  await app.press('Escape');
  await app.sleep(2);
  await app.screenshot('TC_GRBI_056');
  // EXPECTED: Rate = M.R.P 120.00 (app puts 100.00, the Sale Rate - defect)
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate" and contains(.,"120.00")]');
  await app.cleanup(async () => {
    // Clean-up: close the converted bill without saving
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
