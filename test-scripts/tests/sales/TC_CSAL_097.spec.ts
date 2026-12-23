// TC_CSAL_097: Challan number and date print on the bill made from several challans   (P3)
// Source: test-cases/trades/common_sale.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screens reused from live-verified steps: Alt+C Sale Challan and the bill's 'Pending Challans of <party>' window ->
// tick (col 0) -> F10 Save -> 'Pending Challan Item' -> F10 Save (TC_CSAL_093, 19-Nov-2026); bill date box
// input[id^="txtbillDate"] (TC_CPUR_008 / TC_ACC_064); Sale Bill list row > #btn-Print / P > 'Select Format' > Preview,
// preview text read from the PDF (lib/invoiceTemplateSteps.printFromList / previewSelected, lib/invoiceDesign.previewText).
// Test data the script makes itself: a NEW party per run (QA_Party_097_<time>), two sale challans for it - D1 = yesterday
// and D2 = today - each QA_Item_Exempt qty 1 (50.00), and the sale bill made from both.
// Data notes: company QA GST Billing General; settings for the test (put back by the fixture): 'Sale Challan' = Yes,
// 'Load Pending Challan' = Selection, 'Sale BackDate Billing' = Yes (for D1).
// QUESTION: the precondition 'sale bill invoice design contains the challan no. / challan date fields' is not made by the
// script (the invoice-designer field names are UNVERIFIED); the bill is printed with the format the Print window offers.
// Destructive: creates a party, two challans and one bill (kept).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as tpl from '../../lib/invoiceTemplateSteps';
import * as id from '../../lib/invoiceDesign';

const pad = (n: number) => String(n).padStart(2, '0');
const day = (offset: number) => { const d = new Date(); d.setDate(d.getDate() + offset); return d; };
/** dd-mm-yyyy / dd/mm/yyyy / dd.mm.yyyy / dd-mm-yy of a date, as a regex */
const dateRe = (d: Date) => new RegExp(`${pad(d.getDate())}[-/.]${pad(d.getMonth() + 1)}[-/.](${d.getFullYear()}|${String(d.getFullYear()).slice(2)})`);

/** Alt+C: challan for `party` dated today + `offset`, QA_Item_Exempt qty 1; returns the Challan No. */
async function challan(app: App, party: string, offset: number): Promise<string> {
  await os.home(app);
  await app.press('Alt+c', { note: 'Sale > Challan > + (Alt+C)' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await os.pickParty(app, party);
  if (offset) {
    await app.click('input[id^="txtbillDate"]', { note: 'Challan date' });
    await app.press('Control+a', { target: 'input[id^="txtbillDate"]' });
    await app.fill('input[id^="txtbillDate"]', `{today${offset}}`, { note: `Date today ${offset}` });
    await app.press('Tab', { target: 'input[id^="txtbillDate"]' });
    await app.sleep(2);
    await app.click('#btnYes', { insideModal: true, optional: true, note: 'Back date: Yes (when asked)' });
    await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Party list re-opened by the date: close it' });
  }
  await os.itemLine(app, os.RATE);
  const no = await app.readValue('[formcontrolname="entryNo"]', 'challanNo', { note: 'Challan No.' });
  const toasts = os.watchToasts(app);
  for (let i = 0; i < 3 && !/Saved Successfully/.test(await toasts()); i++) {
    await app.press('F10', { note: 'F10 Save the challan' });
    await app.sleep(3);
  }
  expect(await toasts(), `challan ${no} is saved`).toMatch(/Sale Challan Saved Successfully/);
  await os.home(app);
  return no;
}

test('Challan number and date print on the bill made from several challans',
  { tag: ['@TC_CSAL_097', '@p3', '@sales', '@challan', '@print'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_097', createsData: true });
  const party = os.freshName('QA_Party_097');
  const d1 = day(-1);
  const d2 = day(0);
  let c1 = '';
  let c2 = '';
  let bill = '';

  await test.step('Precondition: a new party; Sale Challan on, Load Pending Challan = Selection, back-date billing on', async () => {
    await app.useCompany(os.COMPANY);
    await app.setSetting('Sale Challan = Yes');
    await app.setSetting('Load Pending Challan = Selection');
    await app.setSetting('Sale BackDate Billing = Yes');
    await omore.newParty(app, party);
  });

  await test.step('1. Create Sale > Challan for QA_Party1 (QA_Item1 Qty 1) on day D1, save', async () => {
    c1 = await challan(app, party, -1);
  });

  await test.step('2. Create a second Sale > Challan for QA_Party1 on day D2, save', async () => {
    c2 = await challan(app, party, 0);
  });

  await test.step('3. Create Sale > Bill for QA_Party1, load both pending challans, save', async () => {
    await os.newSaleBill(app);
    await os.pickParty(app, party);
    await app.waitText(`Pending Challans of ${party}`);
    for (const c of [c1, c2]) {
      await app.click(`xpath=(//ngb-modal-window//div[@role="row"][contains(.,"${c}")]//div[@col-id="0"])[1]`, { insideModal: true, note: `Tick challan ${c}` });
      await app.sleep(1);
    }
    await app.click('role=button:F10 Save', { insideModal: true, note: 'F10 Save' });
    await app.waitText('Pending Challan Item');
    await app.click('role=button:F10 Save', { insideModal: true, note: 'F10 Save (all items)' });
    await app.sleep(2);
    await app.assertVisible(`xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"][contains(.,"${os.ITEM}")]`, { note: 'both challan lines are in the bill' });
    bill = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
    await os.saveBill(app);
  });

  await test.step('4. In the Sale > Bill list tick the bill and click Print; look at the preview, stop at the browser print dialog', async () => {
    await os.saleBillList(app);
    await tpl.printFromList(app, bill);
    const text = await tpl.previewSelected(app);
    await app.screenshot('TC_CSAL_097_preview');
    await app.note(`Preview text: ${tpl.flat(text).slice(0, 600)}`);
    expect(text, `the print shows challan no. ${c1}`).toContain(c1);
    expect(text, `the print shows challan no. ${c2}`).toContain(c2);
    expect(text, 'the print shows the date of challan 1 (D1)').toMatch(dateRe(d1));
    expect(text, 'the print shows the date of challan 2 (D2)').toMatch(dateRe(d2));
    // no challan number or date is blank: each challan no. is printed with a date next to it
    for (const c of [c1, c2]) {
      expect(tpl.flat(text), `challan ${c} has its date printed with it`).toMatch(new RegExp(`${c}\\D{0,40}\\d{2}[-/.]\\d{2}[-/.]\\d{2,4}|\\d{2}[-/.]\\d{2}[-/.]\\d{2,4}\\D{0,40}${c}`));
    }
    await id.closePrint(app);
    await os.home(app);
  });
});
