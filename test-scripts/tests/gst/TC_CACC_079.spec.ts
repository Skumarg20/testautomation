// TC_CACC_079: GST-applicable bank charges journal appears in GSTR-3B ITC   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no robot steps) + backend/config/case_details.json
// (the sheet steps below, word for word). KB: support cluster accounts:bank_cheque:5 (GST-applicable bank charges journal
// not shown in GSTR-3B), careportal 299787 (GST expense ledger with 'GST applicable'), careportal 304846 (GSTR-3B).
// Screen facts: Ledger create (Alt+L, F2, #txtlegername, #drpAccountGroup, bank 'Account No') as accounting/TC_ACC_002;
// "GST Applicable" select found by its label (masters/TC_MSTR_061: Applicable / Not Applicable / Non GST seen live);
// Journal list / create / line entry / delete as accounting/TC_CACC_216 and TC_CACC_225 (Cr/Dr cell, Ledger Master
// window, #txt-drAmount-<i>, #txt-crAmount-<i>, GST / RCM select, GST expense popup with HSN and rate); narration
// textarea#remark (accounting/TC_ACC_002); GSTR-3B: Reports > Statutory Report > GSTR-3B -> "GST RETURN 3B" window
// #reportFormat 'Govt. Format GSTR-3B', #returnType Monthly, #filterType month, #btn-OK; ITC row p[title*="All other ITC"]
// with col-ids IntegratedTax / CentralTax / StateUtTax (gst/TC_CACC_076, TC_CACC_078, verified Nov-2026).
// KB rules (backend/knowledge/accounts.yaml): "GST mode + Journal + ledger has GSTIN -> GST expense popup; Journal + bank
// group -> GST expense popup"; Journal header has the "GST Exp" box (gstExpenses).
// UNVERIFIED (the sheet itself: "how GST is entered on a Journal line (auto from the ledger or manual tax rows)"): the
// script takes what the screen offers - the GST expense popup (rate set to 18 when it asks), and when the screen adds no
// tax line at all, the manual tax rows Dr CGST Input / Dr SGST Input (the GST Exp journal of TC_CACC_143's source). The
// 18% box of the ledger form is not known: an 18% option is chosen when the form offers one (QUESTION below).
// Test data the script makes itself (fresh names per run): ledger QA_Bank_Charges_079_<time> (Indirect Expenses, GST
// Applicable = Applicable, 18% when offered; the sheet's QA_Bank_Charges) and bank ledger QA_Bank_079_<time> (Bank
// Accounts); one journal today: Dr charges 100 + input GST 18 (CGST 9 + SGST 9, same state), Cr bank 118.
// Expected values: GSTR-3B ITC baseline read before the journal + 18 (the journal's own tax), and back to the baseline
// after the journal is deleted. Company: QA GST Billing General (os.COMPANY, the sheet's company).
// GST safety: GSTR-3B is only viewed; its JSON / Excel are not used; nothing is filed, uploaded or sent to the GST
// portal / GSTN / IRP / e-way bill system: every such request (and any OTP request) is ABORTED and must be none.
// Destructive: creates two ledgers (they stay) and one journal (DELETED in the last step) in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';

const COMPANY = os.COMPANY;
const AMOUNT = 100;
const GST = 18;
const TAX = Math.round(AMOUNT * GST) / 100;           // 18.00
const HALF = Math.round(AMOUNT * GST / 2) / 100;      // 9.00 (CGST = SGST, same state)
const LAST = '(//ngb-modal-window)[last()]';
const NARRATION = 'QA bank charges GST';
const GST_APPLICABLE = 'xpath=(//*[normalize-space(text())="GST Applicable"]/following::select[1])[1]';
const GST_FILING = /(gst\.gov\.in|gstsystem|\.nic\.in|gstn|einvoice|e-invoice|ewaybill|eway|[/_.=-](irp|irn|ewb|otp)(?![a-z])|(?:^|[/_.=-])(?:generate|send|request|verify)[_-]?otp|gstr\w{0,10}[/_-]?(upload|submit|filing|fileReturn|send)|(upload|submit|filing|send)\w{0,10}gstr)/i;
const ITC_CELL = (col: string) => `xpath=(//div[@role="row"][.//p[contains(@title,"All other ITC")]]//div[@col-id="${col}"])[1]`;

const r2 = (n: number) => Math.round(n * 100) / 100;
const sum = (xs: number[]) => r2(xs.reduce((s, x) => s + x, 0));
type VRow = { ledger: string; dr: number; cr: number };
type Itc = { igst: number; cgst: number; sgst: number };

// ---------------------------------------------------------------- local helpers

/** Master > Ledger (Alt+L) > Create/F2: a NEW ledger in `group` (accounting/TC_ACC_002). `gst`: GST Applicable =
 *  Applicable, and an 18% option when the form offers one. */
async function newLedger(app: App, name: string, typed: string, group: string, gst = false): Promise<void> {
  const page = app.page;
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { note: `Ledger name ${name}` });
  await app.click('#drpAccountGroup');
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', typed);
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a][normalize-space()="${group}"]`, { note: `Account Group ${group}` });
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', group);
  if (await page.locator('#ddlstation').isVisible().catch(() => false)) {
    await app.click('#ddlstation');
    await app.press('O');
    await app.press('t');
    await app.sleep(1.5);
    await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]', { note: 'Station Others' });
  }
  if (await page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', '{{mobile}}', { note: 'Mobile' });
  if (group === 'Bank Accounts') {
    const acc = (await page.locator('#txtAccountNo').isVisible().catch(() => false))
      ? '#txtAccountNo' : 'xpath=(//*[normalize-space(text())="Account No"]/following::input[1])[1]';
    await app.fill(acc, '1234567890', { note: 'Account No' });
  }
  if (gst) {
    await app.select(GST_APPLICABLE, 'Applicable', { note: 'GST Applicable = Applicable' });
    await app.sleep(2);
    const val = await page.locator(GST_APPLICABLE).first().evaluate((e) => {
      const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim();
    }).catch(() => '');
    expect(val, 'GST Applicable = Applicable').toBe('Applicable');
    // QUESTION: the ledger's GST 18% box was never seen live: a visible select of the form offering an 18% option is chosen
    const opt = await page.evaluate(() => {
      const s = [...document.querySelectorAll('select')].filter((e) => (e as HTMLElement).getClientRects().length)
        .find((e) => [...(e as HTMLSelectElement).options].some((o) => /(^|\D)18(\.0+)?\s*%/.test(o.text)));
      if (!s) return '';
      s.setAttribute('data-qa', 'gst18');
      return [...(s as HTMLSelectElement).options].find((o) => /(^|\D)18(\.0+)?\s*%/.test(o.text))!.text.trim();
    });
    if (opt) await app.select('[data-qa="gst18"]', opt, { note: `GST ${opt}` });
    await app.note(opt ? `ledger form: 18% option '${opt}' chosen` : 'ledger form: no 18% option offered (the rate is given in the journal)');
  }
  await app.press('F10', { note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await os.home(app);
}

/** Ledger Master window of a voucher line: search and take the ledger (accounting/TC_CACC_225). */
async function pickLedger(app: App, name: string): Promise<void> {
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill(`xpath=${LAST}//input[@id="SearchBox"]`, name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=${LAST}//div[@role="gridcell"][normalize-space()="${name}"]`, { insideModal: true, note: `Ledger ${name}` });
  await app.press('Enter');
  await app.sleep(2.5);
}

/** Type an amount digit by digit (the voucher grid keeps only typed keys). */
async function digits(app: App, sel: string, amount: number): Promise<void> {
  await app.press('Control+A', { target: sel });
  for (const ch of String(amount)) { await app.press(ch, { target: sel, note: `Amount ${amount}` }); await app.page.waitForTimeout(250); }
}

/** Journal line `i`: Cr/Dr, ledger, amount, Enter (accounting/TC_CACC_225). */
async function line(app: App, i: number, side: 'Dr' | 'Cr', ledger: string, amount: number): Promise<void> {
  await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list to set Cr/Dr' });
  await app.click(`xpath=(//div[@row-index="${i}"]//div[@col-id="creditOrDebit"])[1]`, { note: `Cr/Dr of line ${i + 1}` });
  await app.press(side === 'Dr' ? 'D' : 'C', { note: side });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
  await pickLedger(app, ledger);
  const col = side === 'Dr' ? 'drAmount' : 'crAmount';
  await app.click(`xpath=(//div[@row-index="${i}"]//div[@col-id="${col}"])[1]`, { note: `${side} amount of line ${i + 1}` });
  await app.sleep(1);
  await digits(app, `#txt-${col}-${i}`, amount);
  await app.press('Enter', { target: `#txt-${col}-${i}`, note: `${side} ${amount}` });
  await app.sleep(2);
}

/** The lines of the open voucher grid (ledger, Dr, Cr). */
async function voucherRows(app: App): Promise<VRow[]> {
  const raw = (await app.page.evaluate(() => {
    const out: Record<string, Record<string, string>> = {};
    document.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('ngb-modal-window') || r.closest('.ag-header') || r.closest('[class*="floating"]')) return;
      const k = r.getAttribute('row-index')!;
      out[k] = out[k] || {};
      r.querySelectorAll('[col-id]').forEach((c) => {
        const inp = c.querySelector('input') as HTMLInputElement | null;
        const t = ((inp && inp.value) || (c as HTMLElement).innerText || '').trim();
        if (t) out[k][c.getAttribute('col-id')!] = t;
      });
    });
    return Object.values(out);
  })) as Record<string, string>[];
  const rows = raw.filter((r) => (r.ledgerLinkID || '').trim())
    .map((r) => ({ ledger: r.ledgerLinkID.trim(), dr: os.num(r.drAmount), cr: os.num(r.crAmount) }));
  await app.note(`Journal lines: ${JSON.stringify(rows)}`);
  return rows;
}

const taxLines = (rows: VRow[]) => rows.filter((r) => /CGST|SGST|IGST|UTGST/i.test(r.ledger));

/** When the GST expense popup (HSN + rate) is open: the rate is set to 18 when it is a box of its own, then confirmed.
 *  Returns true when a popup was handled. */
async function gstPopup(app: App): Promise<boolean> {
  let txt = '';
  for (let t = 0; t < 8 && !/HSN/i.test(txt); t++) { txt = await omore.windowsText(app); if (!/HSN/i.test(txt)) await app.sleep(0.5); }
  if (!/HSN/i.test(txt)) return false;
  await app.screenshot('TC_CACC_079_gst_popup');
  expect(txt, 'the GST expense popup has a tax rate field').toMatch(/Rate|GST\s*%|Tax/i);
  // QUESTION: the popup's rate box was never recorded; a select with an 18% option, or an input labelled Rate / GST %, is set
  const kind = await app.page.evaluate(() => {
    const ms = [...document.querySelectorAll('ngb-modal-window')];
    const m = ms[ms.length - 1];
    if (!m) return '';
    const sel = [...m.querySelectorAll('select')].find((s) => [...(s as HTMLSelectElement).options].some((o) => /(^|\D)18(\.0+)?\s*%?$/.test(o.text.trim())));
    if (sel) {
      sel.setAttribute('data-qa', 'rate18');
      return `select:${[...(sel as HTMLSelectElement).options].find((o) => /(^|\D)18(\.0+)?\s*%?$/.test(o.text.trim()))!.text.trim()}`;
    }
    const inp = [...m.querySelectorAll('input')].find((i) => {
      const id = `${i.id} ${i.getAttribute('formcontrolname') ?? ''} ${i.getAttribute('placeholder') ?? ''}`;
      const label = (i.closest('div,td')?.previousElementSibling as HTMLElement | null)?.innerText ?? '';
      return /rate|gst.?per|taxper/i.test(id) || /^(GST\s*)?Rate|GST\s*%/i.test(label.trim());
    });
    if (inp && !(inp as HTMLInputElement).readOnly && !(inp as HTMLInputElement).disabled) { inp.setAttribute('data-qa', 'rate18'); return 'input'; }
    return '';
  });
  if (kind.startsWith('select:')) await app.select('[data-qa="rate18"]', kind.slice(7), { insideModal: true, note: `GST rate ${kind.slice(7)}` });
  else if (kind === 'input') {
    await app.press('Control+a', { target: '[data-qa="rate18"]' });
    await app.fill('[data-qa="rate18"]', GST, { insideModal: true, note: `GST rate ${GST}` });
  } else await app.note('GST expense popup: the rate is not editable (the ledger rate is taken)');
  const ok = `xpath=${LAST}//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="Save" or contains(normalize-space(),"F10")]`;
  if (await app.page.locator(ok).count()) await app.click(ok, { insideModal: true, note: 'Confirm the GST expense popup' });
  else await app.press('F10', { note: 'Confirm the GST expense popup (F10)' });
  await app.sleep(2.5);
  expect(/HSN/i.test(await omore.windowsText(app)), 'the GST expense popup is closed').toBe(false);
  return true;
}

/** Reports > Statutory Report > GSTR-3B, Govt. Format GSTR-3B, Monthly, month `mon`, OK; reads 4(A)(5) All other ITC. */
async function gstr3b(app: App, mon: string, shot: string): Promise<Itc> {
  await os.home(app);
  await app.press('Alt+I', { note: 'Item list (a screen with the side menu)' });
  await app.waitText('Item List');
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]', { note: 'Side menu: Report' });
  await app.clickText('Statutory Report');
  await app.clickText('GSTR-3B', { exact: true });
  await app.waitText('GST RETURN 3B');
  await app.select('#reportFormat', 'Govt. Format GSTR-3B', { insideModal: true, note: 'Report Format: Govt. Format GSTR-3B' });
  await app.select('#returnType', 'Monthly', { insideModal: true, note: 'Return type: Monthly' });
  await app.select('#filterType', mon, { insideModal: true, note: `Month ${mon} (the month of the journal)` });
  await app.click('#btn-OK', { insideModal: true });
  await app.waitText('Eligible ITC');
  await app.sleep(3);
  const read = async (col: string) => os.num(await app.page.locator(ITC_CELL(col)).first().innerText({ timeout: 30000 }));
  const itc = { igst: await read('IntegratedTax'), cgst: await read('CentralTax'), sgst: await read('StateUtTax') };
  await app.note(`GSTR-3B ${mon}: 4(A)(5) All other ITC ${JSON.stringify(itc)}`);
  await app.screenshot(shot);
  return itc;
}

/** Accounting Trans. > Journal list ('Journal Voucher List', today). */
async function journalList(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('journal', { note: 'Accounting Trans. > Journal' });
  await app.waitText('Journal Voucher List');
  await app.sleep(3);
}

// ---------------------------------------------------------------- the test

test('GST-applicable bank charges journal appears in GSTR-3B ITC',
  { tag: ['@TC_CACC_079', '@p2', '@gst', '@gstr3b'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_079', createsData: true });
  const page = app.page;

  const refused: string[] = [];
  const guard = async (route: Route) => {
    const url = route.request().url();
    if (GST_FILING.test(url)) {
      refused.push(`${route.request().method()} ${url.slice(0, 160)}`);
      await route.abort();
      return;
    }
    await route.fallback();
  };
  await page.route('**/*', guard);

  const mon = new Date().toLocaleString('en-US', { month: 'short' });   // 'Dec'
  const charges = os.freshName('QA_Bank_Charges_079');
  const bank = os.freshName('QA_Bank_079');
  const listRow = `xpath=(//div[@role="row"][contains(.,"${charges}") or contains(.,"${bank}")])[1]`;
  let base: Itc = { igst: 0, cgst: 0, sgst: 0 };
  let withJv: Itc = { igst: 0, cgst: 0, sgst: 0 };
  let tax: VRow[] = [];
  let saved = false;
  let deleted = false;

  try {
    await test.step(`Precondition: ${COMPANY}; ledger ${charges} (Indirect Expenses, GST Applicable = Applicable, GST 18%) and bank ledger ${bank}; GSTR-3B ITC of ${mon} before the journal (baseline)`, async () => {
      await app.useCompany(COMPANY);
      await newLedger(app, charges, 'Indirect', 'Indirect Expenses', true);
      await newLedger(app, bank, 'Bank', 'Bank Accounts');
      base = await gstr3b(app, mon, 'TC_CACC_079_before');
    });

    await test.step('1. Open Accounting Trans. > Journal > Create (F2)', async () => {
      await journalList(app);
      await app.press('F2', { note: 'Create (F2)' });
      await app.waitText('Journal Voucher');
      await app.sleep(2);
      await app.click(`xpath=${LAST}//button[normalize-space()="Save"]`, { optional: true, insideModal: true, ifText: 'Preference', note: 'Preferences window: Save' });
      await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list that opens by itself' });
      // the journal is put in GST mode (GST / RCM select, KB api_rules: Journal 58 is the only type with it)
      const picked = await page.evaluate(() => {
        const s = [...document.querySelectorAll('select')].filter((e) => (e as HTMLElement).getClientRects().length && !e.closest('ngb-modal-window'))
          .find((e) => { const o = [...(e as HTMLSelectElement).options].map((x) => x.text.trim().toUpperCase()); return o.includes('GST') && o.includes('RCM'); }) as HTMLSelectElement | undefined;
        if (!s) return '';
        const opt = [...s.options].find((x) => x.text.trim().toUpperCase() === 'GST')!;
        s.value = opt.value; s.dispatchEvent(new Event('change', { bubbles: true }));
        return opt.text.trim();
      });
      await app.note(picked ? `GST / RCM select: ${picked}` : 'No GST / RCM select on the journal');
      // QUESTION: the "GST Exp" box (header label 'GST Exp', gstExpenses) is ticked as the KB's GST expense journal; never recorded live
      const box = 'xpath=(//input[@type="checkbox"][@id="gstExpenses" or @formcontrolname="gstExpenses" or @name="gstExpenses"] | //*[normalize-space(text())="GST Exp"]/preceding::input[@type="checkbox"][1] | //*[normalize-space(text())="GST Exp"]/following::input[@type="checkbox"][1])[1]';
      if (!(await page.locator(box).first().isChecked().catch(() => false))) await app.click(box, { note: 'Tick GST Exp' });
      expect(await page.locator(box).first().isChecked(), 'GST Exp is ticked').toBe(true);
    });

    await test.step(`2. Debit ${charges} ${AMOUNT} with input GST ${GST}% (tax ${TAX}) as the screen offers`, async () => {
      await app.press('Enter', { target: 'input[id^="txtEntryDate"]', optional: true, note: 'Date: today' });
      await app.sleep(1.5);
      await line(app, 0, 'Dr', charges, AMOUNT);
      const popup = await gstPopup(app);
      await app.note(popup ? 'GST expense popup opened on the expense line' : 'no GST expense popup on the expense line');
    });

    await test.step(`3. Credit the bank ledger ${AMOUNT + TAX}`, async () => {
      let rows = await voucherRows(app);
      await line(app, rows.length, 'Cr', bank, AMOUNT + TAX);
      const popup = await gstPopup(app);
      await app.note(popup ? 'GST expense popup opened on the bank line' : 'no GST expense popup on the bank line');
      rows = await voucherRows(app);
      tax = taxLines(rows);
      if (!tax.length) {
        // the screen added no tax line: the manual GST Exp rows (Dr CGST Input / Dr SGST Input, TC_CACC_143's source)
        await app.note('no tax line was added by the screen: manual input tax rows CGST Input / SGST Input');
        await line(app, rows.length, 'Dr', 'CGST Input', HALF);
        await line(app, rows.length + 1, 'Dr', 'SGST Input', HALF);
        rows = await voucherRows(app);
        tax = taxLines(rows);
      }
      const names = tax.map((r) => r.ledger).join(' ');
      expect(tax.every((r) => r.dr > 0), 'input tax lines are on the Dr side').toBe(true);
      expect(sum(tax.map((r) => r.dr)), `input GST on the journal = ${AMOUNT} x ${GST}% = ${TAX.toFixed(2)}`).toBe(TAX);
      if (!/IGST/i.test(names)) {
        expect(sum(tax.filter((r) => /CGST/i.test(r.ledger)).map((r) => r.dr)), `CGST ${HALF.toFixed(2)}`).toBe(HALF);
        expect(sum(tax.filter((r) => /SGST|UTGST/i.test(r.ledger)).map((r) => r.dr)), `SGST ${HALF.toFixed(2)}`).toBe(HALF);
      }
      expect(rows.find((r) => r.ledger === charges)?.dr, `Dr ${charges} ${AMOUNT}`).toBe(AMOUNT);
      expect(rows.find((r) => r.ledger === bank)?.cr, `Cr ${bank} ${AMOUNT + TAX}`).toBe(AMOUNT + TAX);
      expect(sum(rows.map((r) => r.dr)), 'Dr total = Cr total').toBe(sum(rows.map((r) => r.cr)));
    });

    await test.step(`4. Narration '${NARRATION}'; save with End`, async () => {
      await app.fill('textarea#remark', NARRATION, { note: 'Narration' });
      const toasts = os.watchToasts(app);
      await app.press('F10', { note: 'Save (End / F10)' });
      for (let t = 0; t < 30 && !/Saved Successfully/i.test(await toasts()) && !(await os.seen(app, 'Select Format')); t++) await app.sleep(0.5);
      const said = `${await toasts()} ${await omore.windowsText(app)}`;
      expect(said, 'the journal is saved').toMatch(/Saved Successfully|Select Format/i);
      saved = true;
      await os.home(app);
      await journalList(app);
      await app.assertVisible(listRow, { note: 'the journal is in the Journal list (today)' });
    });

    await test.step(`5-6. Open Report > Statutory Report > GSTR-3B; Report Format Govt. Format GSTR-3B, Return type Monthly, month of the journal (${mon}); look at section 4 (A) ITC Available - All other ITC`, async () => {
      withJv = await gstr3b(app, mon, 'TC_CACC_079_with_journal');
      const delta = r2((withJv.igst + withJv.cgst + withJv.sgst) - (base.igst + base.cgst + base.sgst));
      expect(delta, `the journal's input GST (${TAX.toFixed(2)}) is included in GSTR-3B ITC (baseline ${JSON.stringify(base)})`).toBe(TAX);
      const igstLine = tax.some((r) => /IGST/i.test(r.ledger));
      if (igstLine) {
        expect(withJv.igst, `Integrated Tax = baseline + ${TAX.toFixed(2)}`).toBe(r2(base.igst + TAX));
      } else {
        expect(withJv.cgst, `Central Tax = baseline + ${HALF.toFixed(2)}`).toBe(r2(base.cgst + HALF));
        expect(withJv.sgst, `State/UT Tax = baseline + ${HALF.toFixed(2)}`).toBe(r2(base.sgst + HALF));
      }
    });

    await test.step('Expected: deleting the journal reduces the ITC by the same amount', async () => {
      await journalList(app);
      await app.click(`${listRow}//div[@col-id][1]`, { note: 'The journal of this run' });
      await app.press('Enter', { note: 'Open the voucher' });
      await app.sleep(4);
      await app.click('role=button:Del Delete', { note: 'Delete' });
      await app.waitText('Are you sure you want to delete the selected Record?');
      await app.click('#btnYes', { insideModal: true });
      await app.sleep(3);
      deleted = true;
      const after = await gstr3b(app, mon, 'TC_CACC_079_after_delete');
      const drop = r2((withJv.igst + withJv.cgst + withJv.sgst) - (after.igst + after.cgst + after.sgst));
      expect(drop, `deleting the journal reduces the ITC by ${TAX.toFixed(2)}`).toBe(TAX);
      expect(refused, 'nothing was filed, uploaded or sent to the GST portal / GSTN / IRP / e-way bill system, no OTP').toEqual([]);
    });
  } finally {
    await app.cleanup(async () => {
      if (saved && !deleted) {
        // clean-up: the journal of this run is deleted (its ledgers stay, unused)
        await journalList(app);
        if (await page.locator(listRow).count()) {
          await app.click(`${listRow}//div[@col-id][1]`, { note: 'The journal of this run' });
          await app.press('Enter', { note: 'Open the voucher' });
          await app.sleep(4);
          await app.click('role=button:Del Delete', { note: 'Delete' });
          await app.waitText('Are you sure you want to delete the selected Record?');
          await app.click('#btnYes', { insideModal: true });
          await app.sleep(3);
        }
      }
      await os.home(app);
    });
    await page.unroute('**/*', guard);
  }
});
