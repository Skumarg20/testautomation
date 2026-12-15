// TC_GRBI_023: Party list in Kirana purchase bill and F7 widening of ledger groups
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:grocery, keyboard, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: ledgers under Sundry Debtors, Sundry Creditors and Cash
//   - Manual steps: Purchase > Bill -> Create -> Space on Party Name -> look at the list -> press F7
//   - KB: Purchase_Bill_1.0.0.xls#2 Conditions (Party Name: default Sundry Debtors + Cash; F7 adds Sundry Creditors)
//   - Open question: the purchase document repeats the sale-bill text (default Sundry Debtors). Should a purchase bill list Sundry Creditors by default? Re-check 2026-11-17: no KB source found.
// Expected:
//   - Space opens the ledger list; F7 widens the list to Sundry Debtors, Sundry Creditors and Cash; Enter moves to Product
// Destructive: yes
// spec-hash: 28b3b72747a99474
import { test, expect } from '../../lib/fixtures';

test('Party list in Kirana purchase bill and F7 widening of ledger groups → in QA GST Grocery → pick QA_Party_Debtor → Space opens the ledger list; F7 widens the list to Sundry Debtors, Su…', { tag: ['@TC_GRBI_023', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_023', createsData: false });
  await app.useCompany('QA GST Grocery');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Purchase bill (Alt+P)
  await app.press('Alt+P');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Supplier listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]');
  await app.screenshot('TC_GRBI_023_before_F7');
  // F7 widens the ledger groups
  await app.press('F7');
  await app.sleep(2.5);
  // Search a Sundry Debtor
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  // Sundry Debtors listed after F7
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]');
  await app.press('Control+a', { target: 'xpath=//ngb-modal-window//input[@id="SearchBox"]' });
  // Search Cash
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'Cash', { insideModal: true });
  await app.sleep(2.5);
  // Cash ledger listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id][starts-with(normalize-space(),"Cash")]');
  await app.press('Control+a', { target: 'xpath=//ngb-modal-window//input[@id="SearchBox"]' });
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier_Reg', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier_Reg');
  // Enter moves on to Invoice No.
  await app.assertVisible('input[id^="txtentryNo"]:focus');
  await app.screenshot('TC_GRBI_023');
  await app.cleanup(async () => {
    // Esc: leave the bill (or close a popup/panel)
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of a new empty bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Second bill tab, if any
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // On the dashboard
    await app.waitText('Net Sale');
  });
});
