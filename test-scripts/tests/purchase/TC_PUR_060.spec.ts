// TC_PUR_060: A debit note in company A is not visible in company B's list or book
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase-return-debit-note.md DNV-17 (scenarios/auth.md CO-07)
//   - Group: J14b Debit note voucher (Accounting Transactions > Debit Note)
// Expected:
//   - UNVERIFIED (needs two companies)
// Destructive: yes
// spec-hash: 49c5347090cf103f
import { test, expect } from '../../lib/fixtures';

test('A debit note in company A is not visible in company B\'s list or book → in QA GST Billing General → pick QA_Supplier → save → in QA Grocery → UNVERIFIED (needs two companies)', { tag: ['@TC_PUR_060', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_060', createsData: true });
  await app.useCompany('QA GST Billing General');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Debit Note"]');
  await app.waitText('Debit Note Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Debit Note Voucher');
  await app.sleep(2);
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
  await app.fill('#txt-drAmount-0', '163', { insideModal: true });
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Purchase', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="Purchase"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="crAmount" and contains(.,"163.00")]');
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
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Debit Note"]');
  await app.waitText('Debit Note Voucher List');
  await app.sleep(3);
  // Voucher in company A
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"163.00")]]');
  // Company B
  await app.useCompany('QA Grocery');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Debit Note"]');
  await app.waitText('Debit Note Voucher List');
  await app.sleep(3);
  // A's voucher not in B's list
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"163.00")]]');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Reports (Combined Report)
  await app.click('xpath=//a[@title="Reports" and starts-with(@id,"menu-9-")]');
  await app.waitText('Books of Account');
  await app.sleep(2);
  await app.click('xpath=//*[normalize-space()="Books of Account"]/following::a[normalize-space()="Debit Note"][1]');
  await app.waitText('Books of Account : Debit Note');
  await app.sleep(4);
  // Not in B's Debit Note Book
  await app.assertNotVisible('xpath=//div[@role="row"][.//div[contains(.,"QA_Supplier")]][.//div[contains(.,"163.00")]]');
  await app.screenshot('TC_PUR_060_B');
  await app.cleanup(async () => {
    // Back to company A
    await app.useCompany('QA GST Billing General');
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
    await app.sleep(2);
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
    await app.sleep(2);
    await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Debit Note"]');
    await app.waitText('Debit Note Voucher List');
    await app.sleep(3);
    await app.click('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"163.00")]])[1]//div[@col-id="tmp_ledgername"]');
    await app.sleep(1);
    await app.press('Enter');
    await app.sleep(4);
    await app.click('role=button:Del Delete');
    await app.waitText('Are you sure you want to delete the selected Record?');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(4);
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier"]][.//div[@col-id="tmp_amount" and contains(.,"163.00")]]');
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
