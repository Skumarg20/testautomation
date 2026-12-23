// TC_CACC_145: Create a Journal Voucher with GST RCM   (P2)
// Source: D:\Accounting 18_12.xlsx, manual-QA review 18-Dec-2026 (Need Correction): the reviewer's 13 steps
// ("Process to Create a Journal Voucher with GST RCM in MargBooks") replace the old look-only YAML steps. Written
// 18-Dec-2026 (no spec existed).
// Live facts (probe 18-Dec-2026, QA GST Billing General): Control Room row 'GST RCM' = select#ddl4356 (No / Yes) on the
// Control Room screen only (the quick API map has no such label); with GST RCM = Yes a new Journal Voucher shows the
// select [formcontrolname="gstExpenses"] with GST Not Applicable / GST Applicable / GST RCM.
// The setting is set on the Control Room screen (crUi.screenSet) and put back the same way in a finally block.
// Test data the script makes itself (fresh names per run): expense ledger QA_Exp_C145_<time> (Indirect Expenses,
// Reverse Charge = Yes, made after GST RCM = Yes) and
// supplier QA_Sup_C145_<time> (Sundry Creditors).
// QUESTION: the GST RCM journal's own window (GST rate, HSN/SAC) is not recorded; it is driven by captions and every
// window text is logged.
// Destructive: creates two ledgers and a journal of 1,000 with RCM tax in the QA company; GST RCM goes back after.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as crUi from '../../lib/crUi';
// live 18-Dec-2026: the narration box has no id #remark; it is the box under the caption 'Narration'
const NARR_BOX = 'xpath=(//*[normalize-space(text())="Narration"]/following::*[self::textarea or self::input[not(@type="hidden") and not(@type="checkbox")]][1])[1]';
import { setRcm } from '../../lib/rcmRaw';

const GST_KIND = '[formcontrolname="gstExpenses"]';
const LAST = '(//ngb-modal-window)[last()]';

/** The ledger form's Reverse Charge select (shown with Control Room GST RCM = Yes, Direct / Indirect Expenses only;
 *  KB: onedrive GST_RCM_v.1.0 'Ledger Creation'; code KB: createledger.component.html:305 has it under the wrong label
 *  'ITC Availability'). Found by formcontrolname / id, then by label; every visible select is logged. Set to Yes. */
async function setReverseCharge(app: App): Promise<string> {
  const found = await app.page.evaluate(() => {
    const vis = [...document.querySelectorAll('select')].filter((e) => (e as HTMLElement).getClientRects().length) as HTMLSelectElement[];
    const lab = (e: Element) => {
      const box = e.closest('.form-group, .row, div');
      return ((box?.querySelector('label')?.textContent) || (box?.parentElement?.querySelector('label')?.textContent) || '').replace(/\s+/g, ' ').trim();
    };
    const all = vis.map((e) => ({ id: e.id, fcn: e.getAttribute('formcontrolname') || '', label: lab(e), opts: [...e.options].map((o) => o.text.trim()) }));
    const yesOpt = (e: HTMLSelectElement) => [...e.options].some((o) => /^(Yes|Compulsory)$/i.test(o.text.trim()));
    const hit = vis.find((e) => /revers|rcm/i.test(`${e.id} ${e.getAttribute('formcontrolname') || ''}`) && yesOpt(e))
      || vis.find((e) => /Reverse Charge/i.test(lab(e)) && yesOpt(e))
      || vis.find((e) => /ITC Availab/i.test(lab(e)) && yesOpt(e));
    if (hit) hit.setAttribute('data-qa', 'rcm');
    return { all, opt: hit ? [...hit.options].find((o) => /^(Yes|Compulsory)$/i.test(o.text.trim()))!.text.trim() : '' };
  });
  await app.note(`ledger form selects: ${JSON.stringify(found.all)}`);
  // live 21-Dec-2026: the form has #ddlReverseCharge (formcontrolname ReverseCharge, Compulsory / Service Import / Goods,
  // shown under the caption 'ITC Availability' - KB defect D1) and #ddlReverseChargeRCM (ReverseChargeRCM, No / Yes,
  // caption 'Reverse Charge'). The RCM journal reads ReverseChargeRCM (ledgerselection.template.ts setLedgerInCell:
  // rowData.isrevserse = ledgerModel.ReverseChargeRCM), so that one is set to Yes; the type keeps its default.
  await app.select('#ddlReverseChargeRCM', 'Yes', { note: 'Reverse Charge (ReverseChargeRCM) = Yes' });
  await app.sleep(1.5);
  const typ = await app.page.locator('#ddlReverseCharge').first().evaluate((e) => { const x = e as HTMLSelectElement; return (x.options[x.selectedIndex]?.text || '').trim(); }).catch(() => '');
  await app.note(`Reverse Charge type (#ddlReverseCharge): ${typ || '(not shown)'}`);
  return 'Yes';
}

/** The text box after the caption `caption` on the ledger form: type `typed` key by key, take the first offered
 *  option matching `want` (ngb-typeahead / marg list); every option offered is logged. */
async function typeaheadAfter(app: App, caption: string, typed: string, want: RegExp, note: string): Promise<void> {
  // live 21-Dec-2026: 'following::input' after the caption hit a hidden input; the caption's nearest container with a
  // visible text box is used (the 'Search here..' typeahead of HSN/SAC Code / Tax % Type)
  const id = await app.page.evaluate((cap) => {
    const vis = (e: Element) => (e as HTMLElement).getClientRects().length > 0;
    const own = (e: Element) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent || '').join(' ').replace(/\s+/g, ' ').trim();
    const lab = [...document.querySelectorAll('label, span, div, p')].find((e) => vis(e) && own(e).startsWith(cap));
    let c: Element | null = lab ? lab.parentElement : null;
    for (let k = 0; c && k < 5; k++, c = c.parentElement) {
      const inp = [...c.querySelectorAll('input')].find((i) => vis(i) && !['hidden', 'checkbox', 'radio'].includes((i as HTMLInputElement).type));
      if (inp) { if (!inp.id) inp.id = 'qa145_' + cap.replace(/\W+/g, ''); return inp.id; }
    }
    return '';
  }, caption);
  expect(id, `a text box for '${caption}' on the ledger form`).not.toBe('');
  const box = `#${id}`;
  await app.click(box, { note });
  await app.press('Control+a', { target: box });
  for (const k of typed) await app.press(k, { target: box });
  await app.sleep(2.5);
  const opts = app.page.locator('ngb-typeahead-window button, [role="listbox"] [role="option"], marg-autocomplete li, .dropdown-menu.show button, .dropdown-menu.show li');
  const texts = (await opts.allInnerTexts().catch(() => [] as string[])).map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean);
  await app.note(`${caption} offered: ${texts.slice(0, 12).join(' | ') || '(none)'}`);
  const i = texts.findIndex((t) => want.test(t));
  expect(i, `${caption}: an option matching ${want} is offered`).toBeGreaterThanOrEqual(0);
  await opts.nth(i).click();
  await app.sleep(1.5);
  await app.note(`${caption} = ${await app.page.locator(box).first().inputValue().catch(() => '')}`);
}

async function newLedger(app: App, name: string, groupTyped: string, groupLabel: string, rcm = false): Promise<void> {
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
  if (groupLabel === 'Bank Accounts') {
    const acc = (await app.page.locator('#txtAccountNo').isVisible().catch(() => false))
      ? '#txtAccountNo' : 'xpath=(//*[normalize-space(text())="Account No"]/following::input[1])[1]';
    await app.fill(acc, '1234567890', { note: 'Account No' });
  }
  if (rcm) {
    // live 21-Dec-2026 (login 2): with GST Applicable = Not Applicable the form had no Reverse Charge select; the GST
    // fields (HSN/SAC Code, Tax % Type, ITC Availability, Reverse Charge) come with GST Applicable = Applicable
    // (careportal:299787 'GST Expense Entry'; createledger onChangeGSTApplicable makes HSN and Tax % Type required)
    await app.select('#ddlGSTApplicability', 'Applicable', { note: 'GST Applicable = Applicable' });
    await app.sleep(2);
    await typeaheadAfter(app, 'HSN', '9', /./, 'HSN/SAC Code (first offered)');
    await typeaheadAfter(app, 'Tax % Type', '18', /18/, 'Tax % Type 18%');
    await setReverseCharge(app);
    await app.screenshot('TC_CACC_145_rcm_ledger');
  }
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

async function line(app: App, row: number, side: 'Dr' | 'Cr', ledger: string, amount: number): Promise<void> {
  // live 19-Dec-2026: the Cr./Dr. cell is a native <select>: clicking it opened the drop-down and the D / Enter keys
  // were lost in it, so no account list opened. The select is set directly, then the Account cell gets Space.
  await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="creditOrDebit"])[1]`, { optional: true, note: `Cr/Dr of line ${row + 1}` });
  const cd = app.page.locator(`xpath=(//div[@row-index="${row}"]//div[@col-id="creditOrDebit"])[1]//select`);
  if (await cd.count()) {
    await cd.selectOption({ label: side });
    await cd.press('Enter').catch(() => undefined);
  } else {
    await app.press(side === 'Dr' ? 'D' : 'C', { optional: true, note: side });
    await app.press('Enter', { optional: true });
  }
  await app.sleep(1.5);
  if (!(await os.seen(app, 'Ledger Master'))) {
    await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="ledgerLinkID"])[1]`, { optional: true, note: `Account of line ${row + 1}` });
    await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
  }
  await pickLedger(app, ledger);
  const col = side === 'Dr' ? 'drAmount' : 'crAmount';
  if (!(await app.page.locator(`#txt-${col}-${row}:visible`).count())) {
    await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`, { note: `${side} amount of line ${row + 1}` });
    await app.sleep(1);
  }
  // live 19-Dec-2026: line 2 comes pre-filled with the balancing amount (100.00) and Ctrl+A did not select it, so the
  // typed digits were appended (1,00,100.00): the box is set only when it does not already hold the amount
  const box = `#txt-${col}-${row}`;
  if (os.num(await app.page.locator(box).first().inputValue().catch(() => '')) !== amount) {
    await app.fill(box, String(amount), { note: `${side} ${amount}` });
  }
  expect(os.num(await app.page.locator(box).first().inputValue()), `${side} amount of line ${row + 1}`).toBe(amount);
  await app.press('Enter', { target: box, note: `${side} ${amount}` });
  await app.sleep(2);
}


async function journalList(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('journal', { note: 'Accounting Trans. > Journal' });
  await app.waitText('Journal Voucher List');
  await app.sleep(3);
}

/** In an open GST window: choose the rate `rate` in the first select offering it, and type the HSN/SAC if asked. */
async function gstDetails(app: App, rate: string, hsn: string): Promise<string> {
  const text = (await om.windowsText(app)).replace(/\s+/g, ' ');
  await app.note(`GST window: ${text.slice(0, 600) || '(none)'}`);
  if (!text) return '';
  const sel = await app.page.evaluate((r) => {
    const m = [...document.querySelectorAll('ngb-modal-window')].filter((e) => (e as HTMLElement).getClientRects().length).pop();
    const s = m ? [...m.querySelectorAll('select')].find((x) => [...(x as HTMLSelectElement).options].some((o) => o.text.trim().startsWith(r))) : null;
    if (!s) return '';
    if (!s.id) s.id = 'qa_rate_' + Math.random().toString(36).slice(2, 7);
    return s.id;
  }, rate);
  if (sel) {
    const opt = await app.page.locator(`#${sel} option`).evaluateAll((os2, r) => os2.map((o) => (o as HTMLOptionElement).text.trim()).find((t) => t.startsWith(r as string)) || '', rate);
    await app.select(`#${sel}`, opt, { insideModal: true, note: `GST rate ${opt}` });
  }
  const hsnBox = app.page.locator(`xpath=(${LAST}//*[contains(normalize-space(text()),"HSN")]/following::input[1])[1]`);
  if (await hsnBox.count()) await app.fill(`xpath=(${LAST}//*[contains(normalize-space(text()),"HSN")]/following::input[1])[1]`, hsn, { insideModal: true, note: `HSN/SAC ${hsn}` });
  // live 21-Dec-2026 (login 2, registered company): the 'RCM Expenses Details' window has a mandatory 'Invoice No'
  // (Save without it: toast 'Invoice No. Is Required !', the window stays open and no tax lines are added)
  const INV = `xpath=(${LAST}//*[normalize-space(text())="Invoice No"]/following::input[not(@type="hidden")][1])[1]`;
  if (await app.page.locator(INV).isVisible().catch(() => false) && !(await app.page.locator(INV).inputValue().catch(() => ''))) {
    await app.fill(INV, `QA145${Date.now().toString().slice(-6)}`, { insideModal: true, note: 'Invoice No (mandatory in the RCM window)' });
  }
  await app.screenshot('TC_CACC_145_gst_window');
  return text;
}

test('Create a Journal Voucher with GST RCM → Control Room: GST RCM = Yes, Save → Accounting Trans. > Journal > Create (F2) → GST RCM option → Dr expense ledger, Cr party ledger, date, amount 1,000 → GST rate 18% and HSN/SAC → RCM tax amount and ledger entries shown → narration → F10 → Journal Voucher saved',
  { tag: ['@TC_CACC_145', '@p2', '@accounting', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_145', createsData: true });
  const exp = os.freshName('QA_Exp_C145');
  const sup = os.freshName('QA_Sup_C145');
  let rcmBefore = '';
  let gstText = '';

  await app.useCompany(os.COMPANY);
  await newLedger(app, sup, 'Sundry Cred', 'Sundry Creditors');

  try {
    await test.step('1-2. Go to Control Room > GST RCM; set GST RCM = Yes and click on Save', async () => {
      rcmBefore = await crUi.screenSet(app, 'select#ddl4356', 'Yes', 'GST RCM');
      await app.note(`GST RCM: ${rcmBefore} -> Yes`);
    });

    // live 18/19-Dec-2026: the RCM journal's first line did not offer a plain expense ledger. Code KB
    // (ledgerselection.template.ts openLedgerList: gstExpenses == 3 sets rcmApplicable for line 1;
    // voucher.component.ts prepareGSTDetailGrid takes the row with isrevserse == ReverseChargeRCM): the expense ledger
    // must have Reverse Charge = Yes, a field the ledger form shows only after GST RCM = Yes. So it is made here.
    await test.step(`Test data: expense ledger ${exp} (Indirect Expenses, Reverse Charge = Yes)`, async () => {
      await newLedger(app, exp, 'Indirect', 'Indirect Expenses', true);
    });

    await test.step('3-5. Go to Accounting Trans. > Journal; click Create or press F2: the Journal Voucher creation window opens', async () => {
      await journalList(app);
      await app.press('F2', { note: 'Create (F2)' });
      await app.waitText('Journal Voucher');
      await app.sleep(3);
      await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list that opens by itself' });
    });

    await test.step('6. Select the GST RCM option', async () => {
      const opts = await app.page.locator(`${GST_KIND} option`).allInnerTexts();
      await app.note(`GST options: ${opts.join(' | ')}`);
      expect(opts.map((o) => o.trim()), 'the Journal offers the GST RCM option').toContain('GST RCM');
      await app.select(GST_KIND, 'GST RCM', { note: 'GST RCM' });
      await app.sleep(2);
      await app.screenshot('TC_CACC_145_rcm_selected');
      await app.note(`after GST RCM: ${(await om.windowsText(app)).replace(/\s+/g, ' ').slice(0, 400) || '(no window)'}`);
      await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list' });
    });

    await test.step(`7-9. Select the expense ledger ${exp} (Dr) and the party ledger ${sup} (Cr); date today; expense amount 1000`, async () => {
      // live 18-Dec-2026: with GST RCM chosen, the new expense ledger was not offered in the Dr account list: the
      // list offered is logged first (search box empty), so a filter of the RCM journal shows in the report
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="ledgerLinkID"])[1]', { optional: true, note: 'Account of line 1' });
      await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
      await app.sleep(2);
      const offered = await app.page.locator('xpath=(//ngb-modal-window)[last()]//div[@col-id="LedgerName" or @col-id="ledgerName"][@role="gridcell"]').allInnerTexts().catch(() => [] as string[]);
      const total = (await om.windowsText(app)).match(/Total No of Ledgers\s*:\s*\d+/)?.[0] || '';
      await app.note(`RCM journal Dr list (${total}): ${offered.slice(0, 40).join(' | ')}`);
      test.info().annotations.push({ type: 'RCM Dr list', description: `${total} ${offered.slice(0, 40).join(' | ')}` });
      await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the list' });
      await app.sleep(1);
      await line(app, 0, 'Dr', exp, 1000);
      gstText += await gstDetails(app, '18', '998599');
      await app.click(`xpath=${LAST}//button[contains(normalize-space(.),"Save") or normalize-space()="OK" or normalize-space()="Ok"]`, { optional: true, insideModal: true, note: 'Save the GST details' });
      await app.sleep(2);
      // live 21-Dec-2026 (login 2): the party was picked in the list on line 2 but the Account cell stayed empty: every
      // toast / window shown while line 2 is entered is logged, so the app's reason is in the report
      const t2 = os.watchToasts(app);
      try {
        await line(app, 1, 'Cr', sup, 1000);
      } finally {
        const why = `${await t2()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ').trim();
        console.log(`  [RCM line 2] party ${sup}: toasts / windows: ${why || '(none)'}`);   // app steps are no-ops after a failed step
        test.info().annotations.push({ type: 'RCM line 2', description: why || '(no message)' });
        await app.page.screenshot({ path: test.info().outputPath('TC_CACC_145_line2.png') }).catch(() => undefined);
      }
      await app.press('Escape', { optional: true, ifText: 'Bill Adjustment', note: 'Skip the Bill Adjustment (new party)' });
    });

    await test.step('10-11. Select the GST rate and HSN/SAC; verify the GST RCM amount and ledger entries', async () => {
      gstText += await gstDetails(app, '18', '998599');
      await app.click(`xpath=${LAST}//button[contains(normalize-space(.),"Save") or normalize-space()="OK" or normalize-space()="Ok"]`, { optional: true, insideModal: true, note: 'Save the GST details' });
      await app.sleep(2);
      const body = (await app.page.locator('body').innerText()).replace(/\s+/g, ' ');
      await app.screenshot('TC_CACC_145_entries');
      const rows = await app.page.locator('xpath=//div[@role="row"][@row-index]').allInnerTexts();
      await app.note(`journal lines: ${JSON.stringify(rows.map((r) => r.replace(/\s+/g, ' ')))}`);
      expect(`${gstText} ${body}`, 'the GST RCM tax (18% of 1,000 = 180.00, or CGST/SGST 90.00 each) is shown').toMatch(/180\.00|90\.00/);
      expect(rows.join(' '), 'an RCM tax ledger line is in the entries').toMatch(/RCM|Reverse Charge/i);
    });

    await test.step('12. Enter Narration', async () => {
      if (await app.page.locator(NARR_BOX).count()) await app.fill(NARR_BOX, 'QA GST RCM TC_CACC_145', { note: 'Narration' });
    });

    await test.step('13. Press F10 or click on Save to save the Journal Voucher', async () => {
      const toasts = os.watchToasts(app);
      await app.press('F10', { note: 'Save (F10)' });
      for (let t = 0; t < 20 && !/Saved Successfully/i.test(await toasts()) && !(await os.seen(app, 'Select Format')); t++) {
        // live 21-Dec-2026 run 6: the supplier is bill-by-bill - 'In Case Of Bill By Bill , Adjust Bill Adjustment' and the
        // Bill Adjustment window: nothing ticked, F10 / Proceed keeps the amount as a new reference
        if (await os.seen(app, 'Bill Adjustment')) { await os.adjSave(app, 'Yes'); await app.click('xpath=//button[normalize-space()="Proceed"]', { optional: true, insideModal: true }); }
        await app.sleep(0.5);
      }
      const said = `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ').trim();
      await app.note(`Save: ${said}`);
      await app.screenshot('TC_CACC_145_saved');
      expect(said, 'the Journal Voucher is saved').toMatch(/Saved Successfully|Select Format/i);
      await app.click('role=button:Close', { insideModal: true, optional: true });
      await os.leave(app);
      await journalList(app);
      await app.assertVisible(`xpath=//div[@role="row"][contains(.,"${exp}") or contains(.,"${sup}")]`, { note: 'the RCM journal is listed' });
    });
  } finally {
    // raw Playwright calls: App steps are no-ops after a failed step, so crUi could not put it back (live 18-Dec-2026)
    if (rcmBefore && rcmBefore !== 'Yes') {
      const back = await setRcm(app.page, rcmBefore).catch((e) => `FAILED ${String(e).slice(0, 150)}`);
      console.log(`GST RCM put back to ${rcmBefore}: now ${back}`);
      test.info().annotations.push({ type: 'GST RCM put back', description: back });
    }
  }
  await os.home(app);
});
