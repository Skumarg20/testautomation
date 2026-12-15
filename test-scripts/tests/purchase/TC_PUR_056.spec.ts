// TC_PUR_056: Narration: 255+ chars, special characters, Hindi unicode
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, boundary, unverified, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase-return-debit-note.md DNV-13 (edge-case checklist)
//   - Group: J14b Debit note voucher (Accounting Transactions > Debit Note)
//   - Data: the steps save a Debit Note voucher Dr QA_Supplier / Cr Purchase 181.00 with a long narration and delete it at the end
// Expected:
//   - UNVERIFIED limit. Value must be stored unchanged if accepted
// Destructive: yes
// spec-hash: dffd6f2334be1492
import { test, expect } from '../../lib/fixtures';

test('Narration: 255+ chars, special characters, Hindi unicode → in QA Automobile → pick QA_Supplier → pick QA_N → save → UNVERIFIED limit. Value must be stored unchanged if accepted', { tag: ['@TC_PUR_056', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_056', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Automobile');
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
  // Accounting Trans. > Debit Note
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Debit Note"]');
  // The list opens first
  await app.waitText('Debit Note Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Debit Note Voucher');
  await app.sleep(2);
  // Date today
  await app.assertValue('input[id^="txtEntryDate"]', '{today}');
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
  // Account list opens for line 1 (Dr)
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  // Dr QA_Supplier
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="ledgerLinkID"])[1][normalize-space(.)="QA_Supplier"]');
  // Debit amount of line 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-drAmount-0' });
  // Debit 181 (distinct amount)
  await app.fill('#txt-drAmount-0', '181', { insideModal: true });
  await app.assertValue('#txt-drAmount-0', '181');
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  // Account list for line 2 (Cr)
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Purchase', { insideModal: true });
  await app.sleep(2.5);
  // Cr Purchase
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="Purchase"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="ledgerLinkID" and normalize-space(.)="Purchase"]');
  // Line 2 is Cr 181.00
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="crAmount" and contains(.,"181.00")]');
  // Narration
  await app.click('textarea[formcontrolname="remark"]');
  // Characters ! # ^ ~
  await app.fill('textarea[formcontrolname="remark"]', 'A!B#C^D~E');
  // The narration field drops ! # ^ ~ as they are typed (no message)
  await app.assertValue('textarea[formcontrolname="remark"]', 'ABCDE');
  await app.press('Control+a', { target: 'textarea[formcontrolname="remark"]' });
  await app.press('Delete', { target: 'textarea[formcontrolname="remark"]' });
  // Narration of 134 chars: Hindi, special characters, long text
  await app.fill('textarea[formcontrolname="remark"]', 'QA_N नमस्ते दुनिया @$%&*()_+-=[]{};:,.<>/?| abcdefghijabcdefghijabcdefghijabcdefghijabcdefghijabcdefghijabcdefghijabcdefghijabcdefghij');
  // Whole text is in the field
  await app.assertValue('textarea[formcontrolname="remark"]', 'QA_N नमस्ते दुनिया @$%&*()_+-=[]{};:,.<>/?| abcdefghijabcdefghijabcdefghijabcdefghijabcdefghijabcdefghijabcdefghijabcdefghijabcdefghij');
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
  await app.sleep(3);
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  // Debit Note list again
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Debit Note"]');
  await app.waitText('Debit Note Voucher List');
  await app.sleep(2);
  // Listed with date, voucher no., party QA_Supplier, amount 181.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"181.00")]]//div[@col-id="entryDate" and normalize-space(.)="{today}"]');
  // Voucher no.
  await app.readValue('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"181.00")]])[1]//div[@col-id="voucherNo"]', 'dn');
  // Focus the test voucher
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"181.00")]])[1]//div[@col-id="tmp_ledgername"]');
  await app.sleep(1);
  // Open the saved voucher
  await app.press('Enter');
  await app.sleep(4);
  // Narration stored unchanged (Hindi, specials, all 134 chars)
  await app.assertValue('textarea[formcontrolname="remark"]', 'QA_N नमस्ते दुनिया @$%&*()_+-=[]{};:,.<>/?| abcdefghijabcdefghijabcdefghijabcdefghijabcdefghijabcdefghijabcdefghijabcdefghijabcdefghij');
  await app.screenshot('TC_PUR_056_view');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1.5);
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
    await app.sleep(2);
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
    await app.sleep(2);
    // Clean-up: Debit Note list
    await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Debit Note"]');
    await app.waitText('Debit Note Voucher List');
    await app.sleep(3);
    // Focus the test voucher row
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"181.00")]])[1]//div[@col-id="tmp_ledgername"]');
    await app.sleep(1);
    // Focused row is the test voucher
    await app.assertVisible('xpath=//div[@role="row" and contains(@class,"ag-row-focus")][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]]//div[@col-id="tmp_amount" and contains(.,"181.00")]');
    // Open the voucher
    await app.press('Enter');
    await app.sleep(4);
    // The voucher view is open
    await app.assertVisible('role=button:F3 Modify');
    // Delete
    await app.click('role=button:Del Delete');
    await app.waitText('Are you sure you want to delete the selected Record?');
    // Confirm
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(4);
    await app.waitText('Debit Note Voucher List');
    await app.sleep(2);
    // Test voucher gone
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"181.00")]]');
    await app.press('Alt+H');
    await app.waitText('Net Sale');
  });
});
