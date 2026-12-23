// TC_CACC_238: Agency wise receivable outstanding lists outstanding grouped by agency (company)   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW Bill-By-Bill debtor QA_Party_CACC_238_<time> (the sheet's QA_Party_Debtor) with
// two credit sale bills: bill A = QA_Item_Exempt 20 x 50 = 1,000 (os.saleBill) and bill B = 1 x QA_Item_GST12 at its own
// rate (value read from the bill). The agency (company) of each item is read from the Item List, so the expected
// grouping comes from the data: the party's amount under each agency = the bills of that agency's item.
// Data notes: company QA GST Billing General (os.COMPANY). Menu Receivable > Agency Wise clicked by text, as FE_OS_059.
// QUESTION: if both items belong to the same agency the "two agencies" precondition is not met; the case then checks one group.
// QUESTION: the Agency Wise report's select step, its grid layout, the Print icon and the 'Recalculate-Single-Ledger-Balance'
// control (system-kb master.md Ledger (24) outstandingagencyreport) are not recorded: found by text / title.
// Destructive: creates a party and two sale bills in the QA company (left there).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

const ITEM_B = 'QA_Item_GST12';

/** One credit sale bill of `qty` x `item` at the item's own rate for the existing `party`; returns Bill No. and Invoice Value. */
async function saleBillItem(app: App, party: string, item: string, qty: number): Promise<{ no: string; value: number }> {
  await os.newSaleBill(app);
  await os.pickParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party);
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item on line 1' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true, note: `Search ${item}` });
  await app.sleep(3);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(3);
  await app.press('Enter', { optional: true, ifText: 'Closing Qty.', note: 'Take the batch (batch-wise item only)' });
  await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${item}")]`, { note: `Line 1 is ${item}` });
  if (!(await app.page.locator('#txt-quantity-0:visible').count())) await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell' });
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', qty, { note: `Qty ${qty}` });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0', note: 'Rate: the item\'s own' });
  await app.sleep(1.5);
  await app.press('Enter', { target: '#txt-discount1-0', optional: true });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true, note: 'Loss alert: Yes (when shown)' });
  const no = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
  const value = os.num(await app.page.locator('xpath=(//div[contains(@class,"bill-value-text")])[last()]').innerText().catch(() => ''));
  await app.note(`Bill ${no}: ${qty} x ${item}, Invoice Value ${value}`);
  await os.saveBill(app);
  return { no, value };
}

/** The agency (company) of `item` from the Item List (Alt+I): the cell under a 'Company' / 'Agency' header. */
async function itemAgency(app: App, item: string): Promise<string> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."]', item, { note: `Search ${item}` });
  await app.sleep(3);
  const v = await app.page.evaluate((name) => {
    const head = ([...document.querySelectorAll('.ag-header-cell[col-id]')] as HTMLElement[]).find((h) => /^(company|agency)/i.test((h.innerText || '').trim()));
    const row = ([...document.querySelectorAll('.ag-row')] as HTMLElement[]).find((r) => [...r.querySelectorAll('[col-id]')].some((c) => ((c as HTMLElement).innerText || '').trim() === name));
    const cell = head && row ? (row.querySelector(`[col-id="${head.getAttribute('col-id')}"]`) as HTMLElement | null) : null;
    return cell ? (cell.innerText || '').trim() : '';
  }, item);
  await app.note(`Agency of ${item}: '${v}'`);
  await os.home(app);
  return v;
}

const rowsWith = (g: rs.Grid, text: string) => g.rows.filter((r) => Object.values(r).some((v) => v.includes(text)));
/** The largest amount in a row (its outstanding; the other numbers are days / counts). */
const amountOf = (r: rs.GridRow) => Math.max(0, ...Object.values(r).filter((v) => /\d+\.\d{2}/.test(v)).map((v) => os.num(v)));

test('Agency wise receivable outstanding lists outstanding grouped by agency (company)',
  { tag: ['@TC_CACC_238', '@p3', '@reports', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_238', createsData: true });
  const party = os.freshName('QA_Party_CACC_238');
  let billA = { no: '', value: 1000 };
  let billB = { no: '', value: 0 };
  const agency: Record<string, string> = {};
  let g: rs.Grid = { heads: [], rows: [] };

  await test.step('Precondition: items of at least two companies (agencies) sold on credit to QA_Party_Debtor', async () => {
    await app.useCompany(os.COMPANY);
    billA.no = await os.saleBill(app, party, 1000, { create: true });
    billB = await saleBillItem(app, party, ITEM_B, 1);
    agency.A = await itemAgency(app, os.ITEM);
    agency.B = await itemAgency(app, ITEM_B);
    expect(agency.A && agency.B, 'both items have an agency (company)').toBeTruthy();
    // QUESTION: the precondition wants two agencies; recorded when the two items share one
    if (agency.A === agency.B) await app.note(`QUESTION: ${os.ITEM} and ${ITEM_B} are both of agency ${agency.A}`);
  });

  await test.step('1. Open Report > Combined Report > Accounts tab > Outstanding Report > Receivable > Agency Wise.', async () => {
    await rs.openReport(app, 'receivable');
    await app.clickText('Agency Wise', { note: 'Receivable > Agency Wise' });
    await app.sleep(4);
  });

  await test.step('2. Select the agency and the date; press Enter / OK.', async () => {
    // all agencies (both of the test) and the default date (today is in it)
    await app.press('Enter', { note: 'Select: all agencies, default date' });
    await app.sleep(5);
    g = await rs.readGrid(app);
    await app.screenshot('TC_CACC_238');
    await app.note(`Agency wise: columns ${JSON.stringify(g.heads)}; ${g.rows.length} rows`);
  });

  await test.step('3. Look at the grouping by agency.', async () => {
    const text = g.rows.map((r) => Object.values(r).join(' | ')).join('\n');
    expect(text, `the report shows the agency ${agency.A}`).toContain(agency.A);
    expect(text, `the report shows the agency ${agency.B}`).toContain(agency.B);
    expect(rowsWith(g, party).length, 'the test party is listed').toBeGreaterThan(0);
    // the party's amount under each agency = the bills of that agency's item
    const want: Record<string, number> = {};
    want[agency.A] = (want[agency.A] ?? 0) + billA.value;
    want[agency.B] = (want[agency.B] ?? 0) + billB.value;
    for (const [ag, amt] of Object.entries(want)) {
      // group = the rows from the agency's heading row to the next agency heading
      const start = g.rows.findIndex((r) => Object.values(r).some((v) => v.trim() === ag));
      expect(start, `agency group ${ag} is shown`).toBeGreaterThanOrEqual(0);
      const others = Object.keys(want).filter((x) => x !== ag);
      let end = g.rows.findIndex((r, i) => i > start && Object.values(r).some((v) => others.includes(v.trim())));
      if (end < 0) end = g.rows.length;
      const inGroup = g.rows.slice(start, end).filter((r) => Object.values(r).some((v) => v.includes(party)));
      expect(inGroup.length, `the party is listed under agency ${ag}`).toBeGreaterThan(0);
      expect(amountOf(inGroup[0]), `the party's outstanding under ${ag} = ${amt}`).toBeCloseTo(amt, 2);
    }
  });

  await test.step('4. Click Export (Excel) and Print.', async () => {
    const xls = await rs.exportReport(app, 'Excel');
    const content = rs.fileText(xls);
    expect(content, 'the Excel file lists the test party').toContain(party);
    // Print: the browser print (window.print) or a print preview window / tab
    await app.page.evaluate(() => { const w = window as unknown as { __prints: number }; w.__prints = 0; window.print = () => { w.__prints += 1; }; });
    const popup = app.page.context().waitForEvent('page', { timeout: 8000 }).then(() => true, () => false);
    await app.click('xpath=(//*[(@title="Print" or @ngbtooltip="Print" or @title="print") and not(ancestor::ngb-modal-window)])[1]', { note: 'Print' });
    await app.sleep(4);
    const prints = await app.page.evaluate(() => (window as unknown as { __prints: number }).__prints).catch(() => 0);
    const preview = await os.seen(app, 'Print Preview') || await os.seen(app, 'Select Format');
    expect(prints > 0 || (await popup) || preview, 'Print produces a print preview').toBe(true);
    await app.press('Escape', { optional: true, note: 'Close the preview' });
    await app.sleep(1.5);
  });

  await test.step("5. On a ledger row run 'Recalculate-Single-Ledger-Balance' and look at the balance.", async () => {
    const before = rowsWith(g, party).reduce((s, r) => s + amountOf(r), 0);
    await app.click(`xpath=(//div[@role="row"][.//div[@col-id][contains(normalize-space(),"${party}")]]//div[@col-id])[1]`, { note: `Ledger row ${party}` });
    await app.click('xpath=(//*[contains(@title,"Recalculate") or contains(@ngbtooltip,"Recalculate") or contains(normalize-space(text()),"Recalculate")][not(ancestor::ngb-modal-window)])[1]', { note: 'Recalculate-Single-Ledger-Balance' });
    await app.sleep(4);
    await app.click('xpath=(//ngb-modal-window//button[normalize-space()="Yes" or normalize-space()="OK" or normalize-space()="Ok"])[last()]', { optional: true, insideModal: true, note: 'Confirm (when asked)' });
    await app.sleep(3);
    const after = rowsWith(await rs.readGrid(app), party).reduce((s, r) => s + amountOf(r), 0);
    expect(after, 'Recalculate on a ledger with a correct balance leaves it unchanged').toBeCloseTo(before, 2);
    expect(after, 'and the balance is the two bills').toBeCloseTo(billA.value + billB.value, 2);
  });

  await rs.home(app);
});
