// TC_CHEM_054: Brk/Exp Issue party list offers creditors, cash and branch ledgers only
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:chemist, trade:pharma, breakage-expiry, masters, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: Purchase > Brk/Exp Issue (+) -> open the party list
//   - KB: brkexp.issue.factory.ts partyTypeFixedId = AccountGroupFixEnum.creditorsAndCashAndBrachDevision
// Expected:
//   - Sundry Creditors, cash and branch ledgers are listed; a pure Sundry Debtors customer is not
// Destructive: yes
// spec-hash: b578ef52ecd25ccb
import { test, expect } from '../../lib/fixtures';

test('Brk/Exp Issue party list offers creditors, cash and branch ledgers only → in QA Chemist → set Brk/Exp Entry = Yes → Sundry Creditors, cash and branch ledgers are listed; a pure Sundry D…', { tag: ['@TC_CHEM_054', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_054', createsData: false });
  await app.useCompany('QA Chemist');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.setSetting('Brk/Exp Entry = Yes');
  await app.setSetting('BRK/EXP Issue = Yes');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  // Purchase > Brk/Exp Issue > Create
  await app.openScreen('purchase_brk_exp');
  await app.sleep(3);
  // Enter on Entry Date
  await app.press('Enter', { target: 'input[id^="txtbillDate"]', optional: true });
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  // Creditor offered
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'Cash', { insideModal: true });
  await app.sleep(2.5);
  // Cash ledger offered
  await app.assertVisible('xpath=//ngb-modal-window//div[@col-id][contains(normalize-space(),"Cash")]');
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Party_Debtor', { insideModal: true });
  await app.sleep(2.5);
  // Pure debtor not offered
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]');
  await app.screenshot('TC_CHEM_054');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
