// TC_CACC_222: Esc on a voucher line resets only that line
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p3
// Tags: trade:all, accounting, keyboard, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Journal -> line 1 complete -> line 2 half filled -> Esc
//   - KB: reviewer-notes-voucher-web.md part 6 (onEscape resets the current line)
// Expected:
//   - Line 2 is cleared; line 1 stays
// Destructive: yes
// spec-hash: eff3df8736bc73b4
import { test, expect } from '../../lib/fixtures';

test('Esc on a voucher line resets only that line → in QA Billing General → Line 2 is cleared; line 1 stays', { tag: ['@TC_CACC_222', '@p3', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_222', createsData: false });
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
  await app.fill('#txt-drAmount-0', '300', { insideModal: true });
  await app.assertValue('#txt-drAmount-0', '300');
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
  // Esc once on line 2
  await app.press('Escape');
  await app.sleep(1.5);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="ledgerLinkID" and contains(normalize-space(.),"Freight - Inward")]');
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="drAmount" and contains(normalize-space(.),"300")]');
  // Line 2 cleared
  await app.assertNotVisible('xpath=//div[@row-index="1"]//div[@col-id="ledgerLinkID" and normalize-space(.)="Cash"]');
  // Journal still open
  await app.waitText('Journal Voucher');
  await app.screenshot('TC_CACC_222');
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
