// FE_ID_048: Challan numbers and converted challan dates print on a bill made from two challans   (P3, Integration; MBC-3682, MBC-3764)
// Expected: both challan numbers and their dates print on the bill.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer)
// Company QA GST Chemist. Test data made by the test: two sale challans to QA_Party_Debtor (1 x QA_Item_GST12 each), then
// one sale bill that loads both. Design QA_ID_Challan_01 (Manage Template, Sale Bill; made when missing) with the challan
// no./date fields (backend tokens GetBillDetails.OtherDetails CHNo / CHDate); bills print with it (Manage Invoice Layout >
// Sale > Bill = Invoice Designer / QA_ID_Challan_01, put back). Challan dates = today (dd-mm-yyyy or dd/mm/yyyy).
// TODO live (not run): the challan form (Alt+C) save; the pending-challan window of a new bill for a party with open
// challans ('Pending Challans' assumed, rows ticked with Space, Enter loads); the designer field names
// ('OtherDetails' > 'CHNo' / 'CHDate') and band ('ReportTitle1').
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const DESIGN = 'QA_ID_Challan_01';

async function saleChallan(app: import('../../lib/app').App): Promise<string> {
  await app.goto('/dashboard');
  await app.press('Alt+c', { note: 'New Sale Challan (Alt+C)' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', ids.PARTY, { insideModal: true });
  await app.sleep(2.5);
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${ids.PARTY}"]`, { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(2);
  await app.press('Enter', { optional: true, note: 'Take the batch' });
  await app.sleep(1.5);
  await app.fill('#txt-unitToEnteredValue-0', '1', { optional: true });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0', optional: true });
  await app.sleep(1.5);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'challanNo');
  await app.pressUntil('F10', 'Saved Successfully');
  await id.closePrint(app);
  await id.leaveSaleBill(app);
  return no;
}

test('Challan numbers and dates print → two sale challans to QA_Party_Debtor → new sale bill → load both challans → save → Bill layout = Invoice Designer QA_ID_Challan_01 with challan no./date fields → Preview → both challan numbers and dates printed',
  { tag: ['@FE_ID_048', '@p3', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_048', createsData: true });
  const page = app.page;
  await id.enterCompany(app);
  try {
    // design with the challan fields
    const fr = await ids.openSaleDesign(app, DESIGN);
    if (!(await id.designText(fr)).includes('CHNo')) {
      await id.dragFieldIntoBand(app, fr, 'OtherDetails', 'CHNo', 'ReportTitle1', 300);
      await id.dragFieldIntoBand(app, fr, 'OtherDetails', 'CHDate', 'ReportTitle1', 500);
      await id.saveDesign(app);
    }
    await id.useBillLayout(app, 'designer', DESIGN);

    // two challans; one bill made from both
    const ch1 = await saleChallan(app);
    const ch2 = await saleChallan(app);
    await app.note(`Challans ${ch1}, ${ch2}`);
    await app.goto('/dashboard');
    await app.press('Alt+n');
    await app.waitText('Select Party');
    await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', ids.PARTY, { insideModal: true });
    await app.sleep(2.5);
    await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${ids.PARTY}"]`, { insideModal: true });
    await app.press('Enter');
    await app.waitText('Challan');
    for (const ch of [ch1, ch2]) {
      await app.click(`xpath=//ngb-modal-window//div[@role="row"][.//div[normalize-space()="${ch}"]]//div[@col-id][1]`, { insideModal: true, note: `Challan ${ch}` });
      await app.press('Space', { note: `Tick challan ${ch}` });
    }
    await app.press('Enter', { note: 'Load the ticked challans' });
    await app.sleep(4);
    await app.pressUntil('F10', 'This is the total amount you need to collect');
    await app.clickText('SAVE', { insideModal: true });
    await app.waitText('Select Format');

    // 1. Print the converted bill with the design > Preview
    const text = await id.previewWith(app, DESIGN);
    await app.screenshot('FE_ID_048');
    await id.closePrint(app);
    await id.leaveSaleBill(app);
    const d = new Date();
    const today = new RegExp(`${String(d.getDate()).padStart(2, '0')}[-/.]${String(d.getMonth() + 1).padStart(2, '0')}[-/.](${d.getFullYear()}|${String(d.getFullYear()).slice(2)})`);
    expect(text, `challan ${ch1} prints`).toContain(ch1);
    expect(text, `challan ${ch2} prints`).toContain(ch2);
    // bill date + two challan dates, all today
    expect((text.match(new RegExp(today.source, 'g')) ?? []).length, 'the two challan dates print besides the bill date').toBeGreaterThanOrEqual(3);
    void page;
  } finally {
    await id.putBackBillLayout(app);
  }
});
