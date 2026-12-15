// TC_CMAS_018: Bill by Bill opening balance opens the bill-wise Opening Balance window
// Source YAML: test-cases/trades/common_masters_admin.yaml (draft, no steps; written by hand from the KB - this spec is the source)
// Module: masters   Priority: p1   Category: SUPPORTING
// Preconditions:
//   - Manual steps: Ledger -> Create -> QA_BBB_Open, Sundry Debtors, Balancing Method Bill by Bill, opening balance 1000 Dr -> Enter
//   - Data: the test creates its own party QA_BBB018_{now} and deletes it at the end
// Expected:
//   - The Opening Balance window opens with the columns S.No., Date, Bill No, Days, Bill Value, Balance Amount, Remark
//   - (bill rows can be entered and saved: the row entry itself is covered by TC_CMAS_020; the grid cells have no ids in the sources)
// Sources: backend/knowledge/accounts.yaml (Create Party: #ddlBalancingMethod, #txtOpeningBalance; 'Opening Balance (Ledger, bill-wise)'
//   AddOpeningBalanceLedger, title 'Opening Balance', grid columns); KB opening-balance-and-ecommerce.md#2-3 (column list);
//   specs copied: masters/TC_CMAS_017 (Create Party + Bill By Bill), TC_MSTR_107 (#txtOpeningBalance, #ddlIsDebitCredit),
//   TC_MSTR_089 (F10 on a Bill By Bill party with opening opens the bill-wise window 'Bill Value Total')
import { test, expect } from '../../lib/fixtures';

test('Bill by Bill opening opens the bill-wise window → QA Billing General → Create Party QA_BBB018_ (Sundry Debtors, Bill By Bill) → Opening 1000 Dr → F10 → Opening Balance window shows S.No., Date, Bill No, Days, Bill Value, Balance Amount, Remark', { tag: ['@TC_CMAS_018', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_018', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Ledger list (Alt+L) -> Create Party
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', 'QA_BBB018_{now}');
  // Account group: Sundry Debtors (default of Create Party)
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
  await app.click('#ddlstation');
  // Station Others
  await app.fill('#ddlstation', 'Oth');
  await app.sleep(2);
  await app.press('Enter');
  // Mobile (required)
  await app.fill('#txtMobile', '{{mobile}}');
  // Balancing Method = Bill By Bill
  await app.select('#ddlBalancingMethod', 'Bill By Bill');
  // Opening Balance 1000 Dr
  await app.click('#txtOpeningBalance');
  await app.press('Control+a');
  await app.fill('#txtOpeningBalance', '1000');
  await app.select('#ddlIsDebitCredit', 'Dr');
  await app.sleep(1);
  // F10: a Bill By Bill party with an opening balance asks the bill-wise opening first
  await app.press('F10');
  await app.waitText('Opening Balance');
  await app.sleep(2);
  // Columns of the bill-wise Opening Balance window
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space()="S.No."]');
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space()="Date"]');
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space()="Bill No"]');
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space()="Days"]');
  await app.assertVisible('xpath=//ngb-modal-window//*[starts-with(normalize-space(),"Bill Value")]');
  await app.assertVisible('xpath=//ngb-modal-window//*[starts-with(normalize-space(),"Balance Amount")]');
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space()="Remark"]');
  await app.screenshot('TC_CMAS_018');
  await app.cleanup(async () => {
    // Close the window and the party form without saving
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    // If the party got saved anyway, delete it
    await app.press('Alt+l');
    await app.waitText('Ledger Master');
    await app.sleep(2);
    await app.fill('input[placeholder="Search here.."]', 'QA_BBB018_{now}');
    await app.sleep(3);
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_BBB018_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
