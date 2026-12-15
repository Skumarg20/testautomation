// TC_CMAS_020: Bill-wise opening rows totalling more than the ledger opening balance are refused
// Source YAML: test-cases/trades/common_masters_admin.yaml (draft, no steps; written by hand from the KB - this spec is the source)
// Module: masters   Priority: p1   Category: CORE
// Preconditions:
//   - Data: party with opening 1000 Dr, Bill By Bill (the test creates QA_BBB020_{now} and deletes it)
//   - Manual steps: enter bill rows of 700 and 500 -> Save
// Expected:
//   - A 'ValidOpeningBal' alert appears and the rows are not saved
// Open question (case): AlertMsg.ValidOpeningBal text is not in the KB (re-checked: code KB query 'AlertMsg ValidOpeningBal' found nothing)
// Sources: backend/knowledge/accounts.yaml (AddOpeningBalanceLedger: 'Bill-wise total must match ledger opening balance'; grid columns have
//   no ids); KB opening-balance-and-ecommerce.md#2-3 (unallocated balance < 0 -> AlertMsg.ValidOpeningBal);
//   specs copied: masters/TC_CMAS_017, TC_MSTR_107, TC_MSTR_089 (bill-wise window, 'Bill Value Total')
import { test, expect } from '../../lib/fixtures';

test('Bill-wise rows above the opening are refused → QA Billing General → Create Party QA_BBB020_ (Bill By Bill, opening 1000 Dr) → F10 → Opening Balance window → rows 700 + 500 → Save → ValidOpeningBal alert, party not saved', { tag: ['@TC_CMAS_020', '@p1', '@masters'] }, async ({ app }) => {
  test.fixme(true, 'AlertMsg.ValidOpeningBal message text is not in the KB, and the bill-wise grid cells (Date / Bill No / Bill Value) have no ids in the sources: record the row entry and the alert once, then remove this line');
  app.meta({ id: 'TC_CMAS_020', createsData: true });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', 'QA_BBB020_{now}');
  await app.click('#ddlstation');
  await app.fill('#ddlstation', 'Oth');
  await app.sleep(2);
  await app.press('Enter');
  await app.fill('#txtMobile', '{{mobile}}');
  await app.select('#ddlBalancingMethod', 'Bill By Bill');
  await app.click('#txtOpeningBalance');
  await app.press('Control+a');
  await app.fill('#txtOpeningBalance', '1000');
  await app.select('#ddlIsDebitCredit', 'Dr');
  await app.sleep(1);
  await app.press('F10');
  await app.waitText('Bill Value Total');
  await app.sleep(2);
  // Row 1: Bill No QA-OB-1, Bill Value 700 (cells reached with the keyboard: the grid has no ids in the sources)
  await app.click('xpath=(//ngb-modal-window//div[@role="row"][@row-index="0"]//div[@col-id])[2]', { insideModal: true });
  await app.press('Enter');
  await app.press('Tab');
  await app.press('Control+a');
  await app.fill('xpath=//ngb-modal-window//div[@row-index="0"]//input', 'QA-OB-1', { insideModal: true });
  await app.press('Tab');
  await app.press('Tab');
  await app.press('Control+a');
  await app.fill('xpath=//ngb-modal-window//div[@row-index="0"]//input', '700', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
  // Row 2: Bill No QA-OB-2, Bill Value 500 -> 700 + 500 = 1200 > opening 1000
  await app.fill('xpath=//ngb-modal-window//div[@row-index="1"]//input', 'QA-OB-2', { insideModal: true });
  await app.press('Tab');
  await app.press('Tab');
  await app.press('Control+a');
  await app.fill('xpath=//ngb-modal-window//div[@row-index="1"]//input', '500', { insideModal: true });
  await app.press('Enter');
  await app.sleep(1);
  // Save the window: refused (unallocated balance 1000 - 1200 < 0)
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(2);
  // The window stays open (rows not saved)
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Bill Value Total")]');
  await app.screenshot('TC_CMAS_020');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+l');
    await app.waitText('Ledger Master');
    await app.sleep(2);
    await app.fill('input[placeholder="Search here.."]', 'QA_BBB020_{now}');
    await app.sleep(3);
    await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_BBB020_{now}"]]//button[starts-with(@id,"Griddeletetbtn")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
