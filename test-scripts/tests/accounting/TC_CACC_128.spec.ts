// TC_CACC_128: Payment list shows Date, Voucher No., Party, Inst. Type, Inst. No., Amount; Enter opens Modify
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: trade:all, accounting, list, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Accounting Transactions > Payment
//   - KB: careportal:303042
// Expected:
//   - 'Payment Voucher List' columns as listed; double click / Enter opens 'Modify Payment Voucher' with Modify, Delete, Print
// Destructive: yes
// spec-hash: 33664c416511737a
import { test, expect } from '../../lib/fixtures';

test('Payment list shows Date, Voucher No., Party, Inst. Type, Inst. No., Amount; Ent… → in QA Billing General → save → \'Payment Voucher List\' columns as listed; double click / Enter opens…', { tag: ['@TC_CACC_128', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_128', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.waitText('Net Sale');
  // Side menu: fold groups
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Accounting Trans.
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  // Accounting Trans. > Payment
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Payment"]');
  await app.waitText('Payment Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Payment Voucher');
  await app.sleep(2);
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
  // Account list for line 1 (Dr)
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Exp_Txn', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Exp_Txn"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-drAmount-0' });
  await app.fill('#txt-drAmount-0', '128');
  await app.assertValue('#txt-drAmount-0', '128');
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  // Account list for line 2 (Cr)
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Cash', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="Cash"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  // Line 2 Cr 128
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="crAmount" and contains(.,"128.00")]');
  // Save
  await app.press('F10');
  // Saved - print popup
  await app.waitText('Format');
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  await app.press('Escape', { optional: true });
  await app.click('role=button:Close', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.waitText('Net Sale');
  // Side menu: fold groups
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Accounting Trans.
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  // Accounting Trans. > Payment
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Payment"]');
  await app.waitText('Payment Voucher List');
  await app.sleep(3);
  // Column Date
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][contains(normalize-space(.),"Date")]');
  // Column Voucher No
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][contains(normalize-space(.),"Voucher No")]');
  // Column Party
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][contains(normalize-space(.),"Party")]');
  // Column Inst. Type
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][contains(normalize-space(.),"Inst. Type")]');
  // Column Inst. No
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][contains(normalize-space(.),"Inst. No")]');
  // Column Amount
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][contains(normalize-space(.),"Amount")]');
  // Focus the test voucher
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Exp_Txn"]][.//div[@col-id="tmp_amount" and contains(.,"128.00")]])[1]//div[@col-id="tmp_ledgername"]');
  await app.sleep(1);
  // Open the voucher
  await app.press('Enter');
  await app.sleep(4);
  // Voucher view is open
  await app.assertVisible('role=button:F3 Modify');
  // Delete button
  await app.assertVisible('role=button:Del Delete');
  // Print button
  await app.assertVisible('xpath=//button[contains(normalize-space(.),"Print")]');
  await app.screenshot('TC_CACC_128');
  await app.press('Escape');
  await app.sleep(2);
  // Back to the list
  await app.waitText('Payment Voucher List');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.waitText('Net Sale');
    // Side menu: fold groups
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
    await app.sleep(2);
    // Side menu: Accounting Trans.
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
    await app.sleep(2);
    // Accounting Trans. > Payment
    await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Payment"]');
    await app.waitText('Payment Voucher List');
    await app.sleep(3);
    // Focus the test voucher
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Exp_Txn"]][.//div[@col-id="tmp_amount" and contains(.,"128.00")]])[1]//div[@col-id="tmp_ledgername"]');
    await app.sleep(1);
    // Open the voucher
    await app.press('Enter');
    await app.sleep(4);
    // Voucher view is open
    await app.assertVisible('role=button:F3 Modify');
    // Clean-up: delete the test voucher
    await app.click('role=button:Del Delete');
    await app.waitText('Are you sure you want to delete the selected Record?');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(4);
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
