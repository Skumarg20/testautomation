// TC_MCAU_089: Sale Return (Credit Note) of a sold IMEI puts it back in stock
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Data: sale bill with SN1 sold to party P
//   - Manual steps: Sale > Return -> party P -> select the bill -> item -> pick SN1 -> Save
//   - Open question: the KB has no Marg Books how-to for serial sale return; whether only serials sold to that bill/party are offered. Re-check 2026-11-17: jira:MBC-16316 (Done) fixed 'IMEI numbers not showing while creating sale return', so the return should list IMEIs; whether only that bill / party serials are offered is still unknown
//   - KB: 09 doc G11/G12 (parameter data travels via ReturnBillDetailLinkId); support:cluster:sale:sale_return:6 (sale return should follow the configured parameter behaviour)
//   - Data: the steps add their own opening serials, sale and return each run (TC_MCAU_090 pattern)
//   - Not checked: party balance (the ledger balance view was never recorded)
// Expected:
//   - Credit note saves; SN1 is offered again in a new sale; party balance reduces by the returned amount
// Sources: TC_MCAU_090 (passed 2026-11-19: opening serials, sale, Sale Return Loading Bills), TC_MCAU_073
// Status: not run yet (written 2026-12-11 from passing siblings)
import { test } from '../../lib/fixtures';

test('Sale Return puts a sold IMEI back → QA Mobile Trade → opening serials QAOP<n>-1/-2 → sale bill with QAOP<n>-1 → save → Sale Return against that bill → save → new sale offers QAOP<n>-1 again', { tag: ['@TC_MCAU_089', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_089', createsData: true });
  await app.useCompany('QA Mobile Trade');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Opening stock: 2 new serials QAOP<n>-1/-2 for QA_Item_IMEI_OP (TC_MCAU_090)
  await app.openScreen('opening_stock');
  await app.click('xpath=//*[normalize-space(text())="Main Store"]');
  await app.press('Enter');
  await app.waitText('QA_Item_IMEI_OP');
  await app.readValue('xpath=//div[@role="row"][.//*[normalize-space(text())="QA_Item_IMEI_OP"]]//div[@col-id="OpeningQty"]', 'op');
  await app.click('xpath=//*[normalize-space(text())="QA_Item_IMEI_OP"]');
  await app.press('Enter');
  await app.waitText('Generate Auto Item Serial Numbers');
  await app.fill('#qty', '2', { insideModal: true });
  await app.fill('#startAutoNo', 'QAOP{ctx.op+1}-1', { insideModal: true });
  await app.click('#save', { insideModal: true });
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="paramPredefineConfig1" and normalize-space()="QAOP{ctx.op+1}-1"]]');
  await app.click('xpath=//button[contains(normalize-space(),"Save") and contains(.,"F10")]');
  await app.sleep(3);
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Sale bill to QA_Party_Debtor with serial QAOP<n>-1
  await app.openScreen('sale_bill');
  await app.press('Escape');
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Space');
  await app.waitText('Select Party');
  await app.waitText('QA_Party_Debtor');
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true });
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  await app.readValue('input[formcontrolname="entryNo"]', 'b');
  await app.press('Enter');
  await app.waitText('Total no of items');
  await app.waitText('QA_Item_IMEI_OP');
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_IMEI_OP"]', { insideModal: true });
  await app.waitText('Avl. Serial No');
  await app.click('xpath=(//ngb-modal-window//div[@role="row" and @row-index=string(//ngb-modal-window//div[@role="row" and .//*[normalize-space(text())="QAOP{ctx.op+1}-1"]]/@row-index)]//span[contains(@class,"ag-selection-checkbox") and not(contains(@class,"ag-hidden"))])[1]', { insideModal: true });
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"1.00")]');
  // F10 to Bill Discount, F10 save
  await app.press('F10');
  await app.press('F10');
  await app.waitText('Sale Bill Saved Successfully');
  await app.waitText('Select Format', { optional: true, timeoutMs: 10000 });
  await app.press('Escape');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // Sale > Return against this bill
  await app.openScreen('sale_return');
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.waitText('Returns of Bills');
  await app.fill('#txtbillNo', '{ctx.b}', { insideModal: true });
  await app.press('Enter', { target: '#txtbillNo' });
  await app.click('xpath=//ngb-modal-window//button[@id="ok"]', { insideModal: true });
  await app.waitText('Loading Bills');
  // The sold IMEI is offered
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space(text())="QAOP{ctx.op+1}-1"]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(2);
  // Returned line: QA_Item_IMEI_OP qty 1
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_IMEI_OP")]');
  // Save the credit note (F10 through Bill Discount; message text AlertMsg.saleReturnNoteSaved not in the KB)
  await app.pressUntil('F10', 'Saved', { max: 3 });
  await app.waitText('Select Format', { optional: true, timeoutMs: 10000 });
  await app.press('Escape');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // New sale: the returned IMEI is offered again
  await app.openScreen('sale_bill');
  await app.press('Escape');
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Space');
  await app.waitText('Select Party');
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.waitText('Total no of items');
  await app.click('xpath=//ngb-modal-window//*[normalize-space(text())="QA_Item_IMEI_OP"]', { insideModal: true });
  await app.waitText('Avl. Serial No');
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//*[normalize-space(text())="QAOP{ctx.op+1}-1"]]');
  await app.screenshot('TC_MCAU_089');
  await app.cleanup(async () => {
    await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { optional: true, insideModal: true });
    await app.closeForm({ optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
