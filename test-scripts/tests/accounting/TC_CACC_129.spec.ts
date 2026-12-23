// TC_CACC_129: Credit / Debit Note voucher list search by voucher number and filter   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Credit note entry as lib/outstandingReportSteps.creditNoteAgst (Credit Note list -> F2 -> line 1 Cr party -> Bill
// Adjustment -> line 2 Dr ledger -> F10); the list's period buttons / #txtfromDate / #txttoDate / #txtApply and the
// 'Search here' box as lib/app.ts widenListPeriod; Voucher No. read by the header text (its column id is not known).
// Company: QA Billing General (the sheet's company).
// Test data the script makes itself: a NEW Bill-By-Bill debtor (QA_Party_CACC_129_<time>, from an unsaved sale bill), a
// NEW expense ledger (QA_Exp_CACC_129_<time>) and two credit notes of 10 and 11 (Cr the party, nothing ticked in Bill
// Adjustment -> kept as advance, Dr the expense ledger).
// Destructive: creates two ledgers and two credit notes; the credit notes are deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import { MONTHS, dmy, today } from '../../lib/render';

const SEARCH = "input[placeholder^='Search here']:not(#controlRoomSearchField) >> visible=true";

async function newLedger(app: App, name: string, groupTyped: string, groupLabel: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2', { note: 'Create (F2)' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { note: `Ledger Name ${name}` });
  await app.click('#drpAccountGroup');
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', groupTyped, { note: `Account Group ${groupLabel}` });
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a][normalize-space()="${groupLabel}"]`, { note: groupLabel });
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', groupLabel);
  if (await app.page.locator('#ddlstation').isVisible().catch(() => false)) {
    await app.click('#ddlstation');
    await app.press('O');
    await app.press('t');
    await app.sleep(1.5);
    await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]', { note: 'Station Others' });
  }
  if (await app.page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', '{{mobile}}');
  await app.press('F10', { note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await os.home(app);
}

async function digits(app: App, sel: string, amount: number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(amount)) { await app.press(ch, { target: sel, note: `Amount ${amount}` }); await app.page.waitForTimeout(250); }
}

async function pickLedger(app: App, name: string): Promise<void> {
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${name}"]`, { insideModal: true, note: `Ledger ${name}` });
  await app.press('Enter');
  await app.sleep(2.5);
}

async function creditNoteList(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('credit_note', { note: 'Accounting Trans. > Credit Note' });
  await app.waitText('Credit Note Voucher List');
  await app.sleep(3);
}

/** Credit Note > Create: Cr `party` `amount` (kept as advance), Dr `drLedger`, F10. */
async function creditNote(app: App, party: string, amount: number, drLedger: string): Promise<void> {
  await creditNoteList(app);
  await app.press('F2', { note: 'Create (F2)' });
  await app.waitText('Credit Note Voucher');
  await app.sleep(2);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="ledgerLinkID"]', { note: 'Line 1: Account' });
  await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
  await pickLedger(app, party);
  await digits(app, '#txt-crAmount-0', amount);
  await app.press('Enter', { target: '#txt-crAmount-0', note: `Cr ${amount}` });
  await app.sleep(3);
  if (await os.seen(app, 'Bill Adjustment')) await os.adjSave(app, 'Yes');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.press('Enter', { optional: true, unlessText: 'Ledger Master', note: 'Line 2' });
  await pickLedger(app, drLedger);
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'Save the credit note' });
  for (let t = 0; t < 16 && !/Saved Successfully/i.test(await toasts()); t++) await app.sleep(0.5);
  expect(await toasts(), `the credit note of ${amount} is saved`).toMatch(/Saved Successfully/i);
  await os.home(app);
}

/** Rows of the list as shown: Voucher No. (by header text) and the whole row text. */
async function listRows(app: App): Promise<{ no: string; date: string; text: string }[]> {
  return app.page.evaluate(() => {
    const head = [...document.querySelectorAll('.ag-header-cell[col-id]')];
    const id = (re: RegExp) => head.find((h) => re.test(((h as HTMLElement).innerText || '').trim()))?.getAttribute('col-id') || '#';
    const vno = id(/^(voucher|vch)\.?\s*no/i);
    const dat = id(/^date$/i);
    return [...document.querySelectorAll('.ag-center-cols-container [role=row][row-index]')].map((r) => {
      const cell = (c: string) => ((r.querySelector(`[col-id="${c}"]`) as HTMLElement | null)?.innerText || '').trim();
      return { no: cell(vno), date: cell(dat), text: ((r as HTMLElement).innerText || '').replace(/\s+/g, ' ') };
    });
  });
}

test('Credit / Debit Note voucher list search by voucher number and filter',
  { tag: ['@TC_CACC_129', '@p3', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_129', createsData: true });
  const party = os.freshName('QA_Party_CACC_129');
  const exp = os.freshName('QA_Exp_CACC_129');
  let mine: { no: string; date: string; text: string }[] = [];
  let all = 0;

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany('QA Billing General');
    await om.newParty(app, party);
    await newLedger(app, exp, 'Indirect Exp', 'Indirect Expenses');
    await creditNote(app, party, 10, exp);       // precondition: two credit notes exist
    await creditNote(app, party, 11, exp);
  });

  await test.step("2. Open Accounting Trans. > Credit Note ('Credit Note Voucher List')", async () => {
    await creditNoteList(app);
    const rows = await listRows(app);
    all = rows.length;
    mine = rows.filter((r) => r.text.includes(party));
    await app.note(`Credit notes listed: ${all}; this run's: ${JSON.stringify(mine)}`);
    expect(mine.length, 'both test credit notes are listed').toBe(2);
  });

  await test.step('3. Note one voucher number and type it in the Search box', async () => {
    expect(mine[0].no, 'the credit note has a voucher number').toBeTruthy();
    await app.fill(SEARCH, mine[0].no, { note: `Search ${mine[0].no}` });
    await app.sleep(3);
  });

  await test.step('4. Look at the rows shown', async () => {
    const rows = await listRows(app);
    await app.screenshot('TC_CACC_129_search');
    expect(rows.length, 'the search shows a row').toBeGreaterThan(0);
    expect(rows[0].no, 'the matching voucher is shown at the top').toBe(mine[0].no);
    expect(rows.every((r) => r.text.includes(mine[0].no)), 'non-matching vouchers are not listed').toBe(true);
    expect(rows.some((r) => r.no === mine[1].no), 'the other test credit note is not listed').toBe(false);
  });

  await test.step('5. Clear the Search box', async () => {
    await app.fill(SEARCH, '', { note: 'Clear the search' });
    await app.sleep(3);
    expect((await listRows(app)).length, 'clearing the search shows all vouchers again').toBe(all);
  });

  await test.step('6. Open the filter, choose Today (or From / To dates covering the vouchers) and click Apply', async () => {
    await app.click("xpath=(//button[normalize-space()='Today' or normalize-space()='Yesterday' or normalize-space()='This Week' or normalize-space()='Last 7 Days' or normalize-space()='This Month' or normalize-space()='Previous Month'])[1]", { note: 'Open the period filter' });
    await app.sleep(1);
    const d = dmy(today());
    for (const box of ['#txtfromDate', '#txttoDate']) {
      await app.press('Control+a', { target: box });
      await app.fill(box, d, { fixedDate: true, note: `${box === '#txtfromDate' ? 'From' : 'To'} ${d}` });
    }
    await app.click('#txtApply', { insideModal: true, note: 'Apply' });
    await app.sleep(3);
    const rows = await listRows(app);
    await app.screenshot('TC_CACC_129_today');
    expect(rows.filter((r) => r.text.includes(party)).length, "today's test credit notes are listed").toBe(2);
    const t = today();
    const forms = [d, d.replace(/-/g, '/'), `${d.slice(0, 2)}-${MONTHS[t.getMonth()]}-${t.getFullYear()}`, `${d.slice(0, 2)} ${MONTHS[t.getMonth()]} ${t.getFullYear()}`];
    expect(rows.every((r) => forms.some((f) => `${r.date} ${r.text}`.toLowerCase().includes(f.toLowerCase()))),
      'the date filter lists only credit notes of the chosen period').toBe(true);
  });

  await test.step('(clean-up) Delete the two test credit notes', async () => {
    for (const r of mine) {
      await creditNoteList(app);
      await app.fill(SEARCH, r.no, { note: `Search ${r.no}` });
      await app.sleep(3);
      await app.click(`xpath=(//div[@role="row"][contains(.,"${party}")])[1]//div[@col-id][1]`, { note: `Credit note ${r.no}` });
      await app.press('Enter', { note: 'Open the voucher' });
      await app.sleep(4);
      await app.press('Delete', { note: 'Del Delete' });
      await app.sleep(1.5);
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true, note: 'Confirmation: Yes' });
      await app.waitText('deleted successfully');
    }
  });

  await os.home(app);
});
