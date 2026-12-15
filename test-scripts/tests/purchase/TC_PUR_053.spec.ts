// TC_PUR_053: Voucher date: backdated within FY, before the FY start, future, 31-03 / 01-04 boundary
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, boundary, unverified, trade:all, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase-return-debit-note.md DNV-10 (edge-case checklist)
//   - Group: J14b Debit note voucher (Accounting Transactions > Debit Note)
// Expected:
//   - UNVERIFIED. EXISTING DN cases use "today" only
// Destructive: yes
// spec-hash: e093a20ea4dbf772
import { test, expect } from '../../lib/fixtures';

test('Voucher date: backdated within FY, before the FY start, future, 31-03 / 01-04 b… → in QA GST Billing General → pick QA_Supplier → save → UNVERIFIED. EXISTING DN cases use "today" only', { tag: ['@TC_PUR_053', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_053', createsData: true });
  await app.useCompany('QA GST Billing General');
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
  await app.waitText('Debit Note Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Debit Note Voucher');
  await app.sleep(2);
  await app.press('Control+a', { target: 'input[id^="txtEntryDate"]' });
  // Date 01-05-2026
  await app.fill('input[id^="txtEntryDate"]', '01-05-2026', { insideModal: true, fixedDate: true });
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
  await app.fill('#txt-drAmount-0', '482', { insideModal: true });
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Purchase', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="Purchase"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="crAmount" and contains(.,"482.00")]');
  // Save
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
  await app.waitText('Debit Note Voucher List');
  await app.sleep(3);
  // Backdated voucher saved with its date (list filter may need the FY)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"482.00")]]//div[@col-id="entryDate" and normalize-space(.)="01-05-2026"]', { fixedDate: true });
  await app.press('F2');
  await app.waitText('Debit Note Voucher');
  await app.sleep(2);
  await app.press('Control+a', { target: 'input[id^="txtEntryDate"]' });
  // Day before FY start
  await app.fill('input[id^="txtEntryDate"]', '31-03-2026', { insideModal: true, fixedDate: true });
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
  await app.sleep(2);
  // Previous-FY date does not move on to the account list
  await app.assertNotVisible('xpath=//ngb-modal-window[.//*[normalize-space()="Ledger Master"]]');
  await app.screenshot('TC_PUR_053_prevfy');
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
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
    await app.waitText('Debit Note Voucher List');
    await app.sleep(3);
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"482.00")]])[1]//div[@col-id="tmp_ledgername"]', { optional: true });
    await app.sleep(1);
    await app.press('Enter');
    await app.sleep(4);
    await app.assertVisible('role=button:F3 Modify');
    await app.click('role=button:Del Delete');
    await app.waitText('Are you sure you want to delete the selected Record?');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(4);
    await app.waitText('Debit Note Voucher List');
    await app.sleep(2);
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"482.00")]]');
  });
});
