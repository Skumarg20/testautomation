// TC_CACC_228: In a payment only the Dr party line opens bill adjustment
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p3
// Tags: trade:all, accounting, outstanding, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Payment double entry -> Cr a Bill-by-Bill party (unusual refund) -> amount
//   - KB: voucher-flow.md section 5 (for a payment voucher only the Dr side opens the popup; for other types both sides can)
// Expected:
//   - No bill adjustment opens on the Cr line of a payment; in a journal the Cr party line does open it
// Destructive: yes
// spec-hash: b94e8a4387123080
import { test, expect } from '../../lib/fixtures';

test('In a payment only the Dr party line opens bill adjustment → in QA Billing General → set Is double entry required = Yes → No bill adjustment opens on the Cr line of a payment; in a journal th…', { tag: ['@TC_CACC_228', '@p3', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_228', createsData: false });
  await app.useCompany('QA Billing General');
  await app.setSetting('Is double entry required = Yes');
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
  // Accounting Trans. > Payment
  await app.click('xpath=//a[starts-with(@id,"menu-4-") and @title="Payment"]');
  // The list opens first
  await app.waitText('Payment Voucher List');
  await app.sleep(3);
  // Create
  await app.press('F2');
  await app.waitText('Payment Voucher');
  await app.sleep(2);
  // Switch to Double
  await app.clickText('Double Entry');
  await app.sleep(2);
  // Date today
  await app.assertValue('input[id^="txtEntryDate"]', '{today}');
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
  await app.press('Escape', { optional: true, ifText: 'Ledger Master' });
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="creditOrDebit"])[1]');
  await app.press('C');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Space', { optional: true, unlessText: 'Ledger Master' });
  // Line 1 (Cr)
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  // Pick QA_Party_Debtor
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(2.5);
  // crAmount of line 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="crAmount"])[1]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-crAmount-0' });
  await app.fill('#txt-crAmount-0', '200', { insideModal: true });
  await app.assertValue('#txt-crAmount-0', '200');
  await app.press('Enter', { target: '#txt-crAmount-0' });
  await app.sleep(1.5);
  await app.sleep(2);
  // Payment: Cr party line opens no bill adjustment
  await app.assertNoText('Bill Adjustment');
  await app.screenshot('TC_CACC_228_pay');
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
  // Create
  await app.press('F2');
  await app.waitText('Journal Voucher');
  await app.sleep(2);
  // Date today
  await app.assertValue('input[id^="txtEntryDate"]', '{today}');
  await app.press('Enter', { target: 'input[id^="txtEntryDate"]' });
  // Line 1 (Dr)
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'Cash', { insideModal: true });
  await app.sleep(2.5);
  // Pick Cash
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="Cash"]', { insideModal: true, note: 'Pick Cash' });
  await app.press('Enter');
  await app.sleep(2.5);
  // drAmount of line 1
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-drAmount-0' });
  await app.fill('#txt-drAmount-0', '200', { insideModal: true });
  await app.assertValue('#txt-drAmount-0', '200');
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(1.5);
  await app.press('Enter', { optional: true });
  // Line 2 (Cr)
  await app.waitText('Ledger Master');
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  // Pick QA_Party_Debtor
  await app.click('xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(2.5);
  await app.press('Enter', { optional: true });
  // Journal: Cr party line opens bill adjustment
  await app.waitText('Bill Adjustment');
  await app.screenshot('TC_CACC_228_jv');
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
});
