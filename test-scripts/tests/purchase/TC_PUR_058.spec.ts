// TC_PUR_058: Print a debit note voucher from the list
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, positive, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase-return-debit-note.md DNV-15 (KB #532ac5b1, #b3d15b6d)
//   - Group: J14b Debit note voucher (Accounting Transactions > Debit Note)
// Expected:
//   - Print window and format list appear. Steps are KB-described for purchase return (PRD-19); the voucher list states print is supported
// Destructive: yes
// spec-hash: c89e260a323a86cb
import { test, expect } from '../../lib/fixtures';

test('Print a debit note voucher from the list → in QA Billing General → pick QA_Supplier_Reg → save → Print window and format list appear. Steps are KB-described for purch…', { tag: ['@TC_PUR_058', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_058', createsData: true });
  await app.useCompany('QA Billing General');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.waitText('Net Sale');
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Accounting Trans.
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  // Debit Note
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Debit Note"]');
  await app.waitText('Debit Note Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Debit Note Voucher');
  await app.sleep(2);
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Supplier_Reg', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-drAmount-0' });
  // Debit 158 (distinct)
  await app.fill('#txt-drAmount-0', '158', { insideModal: true });
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(1.5);
  await app.waitText('Bill Adjustment');
  await app.sleep(1);
  await app.press('F10');
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('F10');
  await app.sleep(2.5);
  await app.press('Enter');
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Purchase', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="Purchase"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="crAmount" and contains(.,"158.00")]');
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
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.waitText('Net Sale');
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Accounting Trans.
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-4-")][contains(normalize-space(.),"Accounting Trans")]');
  await app.sleep(2);
  // Debit Note
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Debit Note"]');
  await app.waitText('Debit Note Voucher List');
  await app.sleep(3);
  await app.readValue('xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="QA_Supplier_Reg"]][.//div[@col-id="tmp_amount" and contains(.,"158.00")]])[1]//div[@col-id="voucherNo"]', 'dn');
  await app.click('input[placeholder="Search here.."]');
  // Search the voucher no.
  await app.fill('input[placeholder="Search here.."]', '{ctx.dn}');
  await app.sleep(3);
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="voucherNo" and normalize-space(.)="{ctx.dn}"]])[1]//div[@col-id="tmp_ledgername"]');
  await app.sleep(1);
  // Open the voucher
  await app.press('Enter');
  await app.waitText('Modify');
  await app.sleep(2);
  // Print
  await app.click('xpath=//button[contains(normalize-space(),"Print")]');
  // Print window with format list
  await app.waitText('Format');
  // Format list
  await app.assertVisible('xpath=//ngb-modal-window//select');
  await app.screenshot('TC_PUR_058');
  await app.cleanup(async () => {
    await app.click('role=button:Close', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.closeForm({ optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
