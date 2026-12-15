// TC_CACC_215: Manually typed duplicate voucher number is caught by the duplicate check
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p1
// Tags: trade:all, accounting, numbering, negative, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Data: QA_ journal number JV-QA-001
//   - Manual steps: new journal -> Voucher No. = JV-QA-001 -> Save
//   - Open question: whether the user is warned or the server mints a new number silently
//   - KB: reviewer-notes-voucher-web.md (voucher no runs the duplicate check), transaction-flow.md 7s (server mints a number only on collision), reviewer-notes-voucher-api.md (IsVoucherExits)
// Expected:
//   - No two journals end up with JV-QA-001: either a duplicate warning or the saved voucher gets the next free number
// Destructive: yes
// spec-hash: da5ed0ef305a11ad
import { test, expect } from '../../lib/fixtures';

test('Manually typed duplicate voucher number is caught by the duplicate check → in QA Billing General → save → No two journals end up with JV-QA-001: either a duplicate warning or…', { tag: ['@TC_CACC_215', '@p1', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_215', createsData: true });
  await app.useCompany('QA Billing General');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: Purchase (folds other groups)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Accounting Trans.
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  // Accounting Trans. > Journal
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Journal"]');
  // The list opens first
  await app.waitText('Journal Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Journal Voucher');
  await app.sleep(2);
  // Number of the first journal
  await app.readValue('[formcontrolname="voucherNo"]', 'vno');
  // Date today
  await app.assertValue('input[id^="txtEntryDate"]', '{today}');
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
  // Line 1 (Dr)
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Freight - Inward', { insideModal: true });
  await app.sleep(2.5);
  // Pick Freight - Inward
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="Freight - Inward"]', { insideModal: true, note: 'Pick Freight - Inward' });
  await app.press('Enter');
  await app.sleep(2.5);
  // drAmount of line 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-drAmount-0' });
  await app.fill('#txt-drAmount-0', '215', { insideModal: true });
  await app.assertValue('#txt-drAmount-0', '215');
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(1.5);
  await app.press('Enter', { optional: true });
  // Line 2 (Cr)
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Cash', { insideModal: true });
  await app.sleep(2.5);
  // Pick Cash
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="Cash"]', { insideModal: true, note: 'Pick Cash' });
  await app.press('Enter');
  await app.sleep(2.5);
  // Save
  await app.press('F10');
  // Saved - print popup
  await app.waitText('Format');
  // Close the print popup
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  // Close the next account list
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  // Close the next empty voucher
  await app.click('role=button:Close', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: Purchase (folds other groups)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Accounting Trans.
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  // Accounting Trans. > Journal
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Journal"]');
  // The list opens first
  await app.waitText('Journal Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Journal Voucher');
  await app.sleep(2);
  // Type the number already used
  await app.fill('[formcontrolname="voucherNo"]', '{ctx.vno}');
  await app.press('Tab', { target: '[formcontrolname="voucherNo"]' });
  await app.sleep(2);
  await app.screenshot('TC_CACC_215_dup_warning');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.click('input[id^="txtEntryDate"]');
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
  // Line 1 (Dr)
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Freight - Inward', { insideModal: true });
  await app.sleep(2.5);
  // Pick Freight - Inward
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="Freight - Inward"]', { insideModal: true, note: 'Pick Freight - Inward' });
  await app.press('Enter');
  await app.sleep(2.5);
  // drAmount of line 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-drAmount-0' });
  await app.fill('#txt-drAmount-0', '216', { insideModal: true });
  await app.assertValue('#txt-drAmount-0', '216');
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(1.5);
  await app.press('Enter', { optional: true });
  // Line 2 (Cr)
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Cash', { insideModal: true });
  await app.sleep(2.5);
  // Pick Cash
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="Cash"]', { insideModal: true, note: 'Pick Cash' });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.press('F10');
  await app.sleep(3);
  await app.screenshot('TC_CACC_215_save');
  await app.click('role=button:Close', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Escape');
  });
  await app.sleep(1.5);
  await app.cleanup(async () => {
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(1.5);
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
  });
  await app.sleep(1);
  await app.cleanup(async () => {
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(2);
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Side menu: Purchase (folds other groups)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Accounting Trans.
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  // Accounting Trans. > Journal
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Journal"]');
  // The list opens first
  await app.waitText('Journal Voucher List');
  await app.sleep(3);
  // Never two journals with the same number
  await app.assertNotVisible('xpath=(//div[@role="row"][.//div[@col-id="voucherNo" and normalize-space(.)="{ctx.vno}"]])[2]');
  await app.screenshot('TC_CACC_215');
  await app.cleanup(async () => {
    // Dashboard
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
    // Side menu: Purchase (folds other groups)
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
    await app.sleep(2);
    // Side menu: Accounting Trans.
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
    await app.sleep(2);
    // Accounting Trans. > Journal
    await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Journal"]');
    // The list opens first
    await app.waitText('Journal Voucher List');
    await app.sleep(3);
    // Clean-up: focus the test voucher row
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="Freight - Inward"]][.//div[@col-id="tmp_amount" and contains(.,"216.00")]])[1]//div[@col-id="tmp_ledgername"]', { optional: true });
  });
  await app.sleep(1);
  await app.cleanup(async () => {
    // Open the voucher
    await app.press('Enter');
  });
  await app.sleep(4);
  await app.cleanup(async () => {
    // Delete
    await app.click('role=button:Del Delete', { optional: true });
    await app.waitText('Are you sure you want to delete the selected Record?', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(4);
  await app.cleanup(async () => {
    // Dashboard
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
    // Side menu: Purchase (folds other groups)
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
    await app.sleep(2);
    // Side menu: Accounting Trans.
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
    await app.sleep(2);
    // Accounting Trans. > Journal
    await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Journal"]');
    // The list opens first
    await app.waitText('Journal Voucher List');
    await app.sleep(3);
    // Clean-up: focus the test voucher row
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="Freight - Inward"]][.//div[@col-id="tmp_amount" and contains(.,"215.00")]])[1]//div[@col-id="tmp_ledgername"]', { optional: true });
  });
  await app.sleep(1);
  await app.cleanup(async () => {
    // Open the voucher
    await app.press('Enter');
  });
  await app.sleep(4);
  await app.cleanup(async () => {
    // Delete
    await app.click('role=button:Del Delete', { optional: true });
    await app.waitText('Are you sure you want to delete the selected Record?', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(4);
});
