// TC_PUR_054: Duplicate voucher number entered manually
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, negative, unverified, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase-return-debit-note.md DNV-11 (edge-case checklist)
//   - Group: J14b Debit note voucher (Accounting Transactions > Debit Note)
// Expected:
//   - UNVERIFIED (reject vs allow). Q11
// Destructive: yes
// spec-hash: a5cf085a455018b0
import { test, expect } from '../../lib/fixtures';

test('Duplicate voucher number entered manually → in QA GST Billing General → save → pick QA_Supplier → UNVERIFIED (reject vs allow). Q11', { tag: ['@TC_PUR_054', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_054', createsData: true });
  await app.useCompany('QA GST Billing General');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  // Accounting Trans. > Debit Note
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Debit Note"]');
  await app.waitText('Debit Note Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Debit Note Voucher');
  await app.sleep(2);
  // transaction-preferences window
  await app.clickText('Save', { optional: true, insideModal: true });
  await app.assertValue('input[id^="txtEntryDate"]', '{today}');
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-drAmount-0' });
  await app.fill('#txt-drAmount-0', '213', { insideModal: true });
  await app.assertValue('#txt-drAmount-0', '213');
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Purchase', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="Purchase"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="crAmount" and contains(.,"213.00")]');
  await app.press('F10');
  // Saved - print popup
  await app.waitText('Format');
  await app.click('role=button:Close', { insideModal: true });
  await app.sleep(3);
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await app.click('role=button:Close', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  // Accounting Trans. > Debit Note
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Debit Note"]');
  await app.waitText('Debit Note Voucher List');
  await app.sleep(3);
  // Existing voucher no.
  await app.readValue('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"213.00")]])[1]//div[@col-id="voucherNo"]', 'vn');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  // Accounting Trans. > Debit Note
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Debit Note"]');
  await app.waitText('Debit Note Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Debit Note Voucher');
  await app.sleep(2);
  await app.press('Control+a', { target: 'input[id^="txtVoucherNo"]' });
  // Type the existing voucher no. (id guessed)
  await app.fill('input[id^="txtVoucherNo"]', '{ctx.vn}');
  await app.click('input[id^="txtEntryDate"]');
  // transaction-preferences window
  await app.clickText('Save', { optional: true, insideModal: true });
  await app.assertValue('input[id^="txtEntryDate"]', '{today}');
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-drAmount-0' });
  await app.fill('#txt-drAmount-0', '214', { insideModal: true });
  await app.assertValue('#txt-drAmount-0', '214');
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Purchase', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="Purchase"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="crAmount" and contains(.,"214.00")]');
  await app.press('F10');
  await app.sleep(3);
  await app.screenshot('TC_PUR_054_save');
  await app.click('role=button:Close', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  // Accounting Trans. > Debit Note
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Debit Note"]');
  await app.waitText('Debit Note Voucher List');
  await app.sleep(3);
  // New voucher does not share the old number
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="voucherNo" and normalize-space(.)="{ctx.vn}"]][.//div[@col-id="tmp_amount" and contains(.,"214.00")]]');
  // Old voucher still listed once
  await app.assertVisible('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"213.00")]])[1]');
  await app.screenshot('TC_PUR_054');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
    await app.sleep(2);
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
    await app.sleep(2);
    // Accounting Trans. > Debit Note
    await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Debit Note"]');
    await app.waitText('Debit Note Voucher List');
    await app.sleep(3);
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"214.00")]])[1]//div[@col-id="tmp_ledgername"]', { optional: true });
    await app.sleep(1);
    await app.press('Enter', { optional: true });
    await app.sleep(4);
    await app.click('role=button:Del Delete', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(4);
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
    await app.sleep(2);
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
    await app.sleep(2);
    // Accounting Trans. > Debit Note
    await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Debit Note"]');
    await app.waitText('Debit Note Voucher List');
    await app.sleep(3);
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"213.00")]])[1]//div[@col-id="tmp_ledgername"]', { optional: true });
    await app.sleep(1);
    await app.press('Enter', { optional: true });
    await app.sleep(4);
    await app.click('role=button:Del Delete', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(4);
  });
});
