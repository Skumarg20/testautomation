// TC_CACC_119: Cheque instrument in a bank receipt needs a cheque number of at least 6 characters   (P1)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run), whose selectors it reuses
// (Receipt Mode Space -> Ledger Master, #txt-instype-0 select 'Cheque', #txt-insno-0); receipt and Bill Adjustment steps
// from lib/outstandingSteps.ts (seen live).
// Company: QA Billing General (the sheet's and the YAML's company; country India).
// Test data the script makes itself: a NEW Bank Accounts ledger (QA_Bank_CACC_119_<time>, Account No 1234567890, as the
// live-run DATA_ACC_contra_ledgers) for QA_Bank_1 and a NEW Bill-By-Bill debtor (QA_Party_CACC_119_<time>, made from an
// unsaved sale bill) for QA_Party_Debtor.
// QUESTION: the exact short-cheque warning text is not documented (sheet: UNVERIFIED); it is checked as a message about
// the cheque, and the focus on Inst. No.
// Destructive: creates two ledgers and a receipt of 100; the receipt is deleted at the end.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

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
  if (groupLabel === 'Bank Accounts') {
    // 'Account No' in Bank Detail is mandatory (seen live 11-Dec-2026, DATA_ACC_contra_ledgers)
    const acc = (await app.page.locator('#txtAccountNo').isVisible().catch(() => false))
      ? '#txtAccountNo' : 'xpath=(//*[normalize-space(text())="Account No"]/following::input[1])[1]';
    await app.fill(acc, '1234567890', { note: 'Account No' });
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
  // live 25-Dec-2026 (rerun fail_step_97 screenshot): Space on Receipt Mode opens a drop-down under the box (Cash Account /
  // the bank ledgers / F2 - Create New), not the 'Ledger Master' window. Then the name is typed (filters the list) and
  // the visible entry whose own text is the name is clicked (as lib serialSteps.pickItemGroup does for such lists).
  for (let t = 0; t < 16 && !app.failed; t++) {
    if ((await os.seen(app, 'Ledger Master')) || (await os.seen(app, 'F2 - Create New'))) break;
    await app.page.waitForTimeout(500);
  }
  if (!app.failed && !(await os.seen(app, 'Ledger Master'))) {
    await app.press('Control+a', { note: 'Ledger drop-down: select the box text' });
    await app.page.keyboard.type(name, { delay: 60 });
    await app.sleep(2.5);
    const hit = app.failed ? null : await app.page.evaluate((g) => {
      const all = [...document.querySelectorAll('body *')] as HTMLElement[];
      const els = all.filter((e) => !e.closest('ngb-modal-window') && !(e instanceof HTMLInputElement)
        && (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim() === g && e.getClientRects().length);
      const e = els.sort((a, b) => a.querySelectorAll('*').length - b.querySelectorAll('*').length)[0];
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, html: e.outerHTML.slice(0, 160) };
    }, name);
    await app.note(`Ledger drop-down: ${hit ? hit.html : `no visible entry ${name}`}`);
    if (hit) await app.page.mouse.click(hit.x, hit.y);
    else await app.press('Enter', { note: `Ledger drop-down: take ${name}` });
    await app.sleep(2.5);
    return;
  }
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@role="gridcell"][normalize-space()="${name}"]`, { insideModal: true, note: `Ledger ${name}` });
  await app.press('Enter');
  await app.sleep(2.5);
}

async function f10(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 / End: save' });
  for (let t = 0; t < 16 && !(await toasts()); t++) await app.sleep(0.5);
  await app.sleep(1);
  return `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ').trim();
}

async function setInsNo(app: App, no: string): Promise<string> {
  if (!(await app.page.locator('#txt-insno-0:visible').count())) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="insno"])[1]', { note: 'Inst. No. cell' });
    await app.sleep(1);
  }
  // the editor's id as other receipt / contra scripts use it (#txt-insno-<row>); the input inside row 0's Inst. No. cell
  // when it has no such id (as the Inst. Type editor had none, live 25-Dec-2026)
  const box = (await app.page.locator('#txt-insno-0:visible').count())
    ? '#txt-insno-0' : 'xpath=(//div[@row-index="0"]//div[@col-id="insno"]//input)[1]';
  await app.press('Control+a', { target: box });
  await app.fill(box, no, { note: `Inst. No. ${no}` });
  return box;
}

test('Cheque instrument in a bank receipt needs a cheque number of at least 6 characters',
  { tag: ['@TC_CACC_119', '@p1', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_119', createsData: true });
  const bank = os.freshName('QA_Bank_CACC_119');
  const party = os.freshName('QA_Party_CACC_119');

  await test.step('1. Log in and open the company QA Billing General', async () => {
    // the debtor is made from the Select Party window of a new sale bill: QA Billing General's baseline is
    // 'Ask Party in Retail Billing = Don't Ask' (Alt+N opened on Cash Account, pool6 24-Dec); put back by the fixture
    await app.useCompany('QA Billing General', { preconds: ['Ask Party in Retail Billing #1 = Ask'] });
    await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
    await newLedger(app, bank, 'Bank', 'Bank Accounts');
    await om.newParty(app, party);
  });

  await test.step('2. Open Accounting Trans. > Receipt and press F2 (Create)', async () => {
    await os.home(app);
    await app.openScreen('receipt', { note: 'Accounting Trans. > Receipt' });
    await app.waitText('Receipt Voucher List');
    await app.sleep(3);
    await app.press('F2', { note: 'Create (F2)' });
    await app.sleep(3);
    await app.waitText('Receipt Voucher');
  });

  await test.step(`3. Receipt Mode: press Space, pick ${bank}, Enter`, async () => {
    await app.press('Space', { note: 'Receipt Mode: open the list' });
    await pickLedger(app, bank);
  });

  await test.step(`4. Account: pick ${party}, Amount 100, Enter (if the Bill Adjustment window opens choose Reference Type Advance and press F10)`, async () => {
    await app.press('Space', { target: '#txt-ledgerLinkID-0', optional: true, unlessText: 'Ledger Master', note: 'Open the ledger list' });
    await pickLedger(app, party);
    await digits(app, '#txt-drAmount-0', 100);
    await app.press('Enter', { target: '#txt-drAmount-0', note: 'Amount 100' });
    await app.sleep(1.5);
    await app.press('Enter', { target: '#txt-crAmount-0', optional: true, note: 'Short amount 0' });
    await app.sleep(3);
    if (await os.seen(app, 'Bill Adjustment')) {
      await app.select('#drpRefType', 'Advance', { insideModal: true, optional: true, note: "Reference Type 'Advance'" });
      await app.sleep(1);
      await os.adjSave(app, 'Yes');
    }
  });

  await test.step('5. Inst. Type: Cheque', async () => {
    if (!(await app.page.locator('#txt-instype-0:visible').count())) {
      await app.click('xpath=(//div[@row-index="0"]//div[@col-id="instype"])[1]', { note: 'Inst. Type cell' });
      await app.sleep(1);
    }
    // live 25-Dec-2026 (rerun 2, fail_step_126 screenshot): the cell's editor (the <select> of template.inst.type.ts,
    // showing 'Cheque') was open but had no id #txt-instype-0; then the select inside row 0's Inst. Type cell is used
    const instType = (await app.page.locator('#txt-instype-0:visible').count())
      ? '#txt-instype-0' : 'xpath=(//div[@row-index="0"]//div[@col-id="instype"]//select)[1]';
    await app.select(instType, 'Cheque', { note: 'Inst. Type Cheque' });
    await app.sleep(1);
  });

  await test.step('6. Inst. No.: type 12345 (5 characters)', async () => {
    await setInsNo(app, '12345');
  });

  await test.step('7. Press F10 / End and read the message', async () => {
    const said = await f10(app);
    await app.note(`Save with cheque no 12345: ${said || '(no message)'}`);
    await app.screenshot('TC_CACC_119_12345');
    expect(said, 'nothing is saved').not.toMatch(/Saved Successfully/i);
    expect(said, 'the save is refused with a cheque-number warning').toMatch(/cheque|ch(q|eq)\.?\s*no|instrument/i);
    await app.click('ngb-modal-window #btnYes >> visible=true', { optional: true, insideModal: true, note: 'OK on the warning' });
    await app.sleep(1);
    const focus = await app.page.evaluate(() => (document.activeElement && document.activeElement.id) || '');
    expect(focus, 'focus goes to Inst. No.').toMatch(/insno/i);
  });

  await test.step('8. Change Inst. No. to 123456 (6 characters); answer No if asked to create a cheque book', async () => {
    const box = await setInsNo(app, '123456');
    await app.press('Enter', { target: box });
    await app.sleep(1.5);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { optional: true, insideModal: true, ifText: 'heque', note: 'Create a cheque book? No' });
  });

  await test.step('9. Press F10 / End', async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'F10 / End: save' });
    await app.sleep(2);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { optional: true, insideModal: true, ifText: 'heque book', note: 'Create a cheque book? No' });
    for (let t = 0; t < 16 && !/Saved Successfully/i.test(await toasts()); t++) await app.sleep(0.5);
    expect(await toasts(), "the receipt saves ('Receipt Voucher Saved Successfully')").toMatch(/Receipt Voucher Saved Successfully/i);
    await os.home(app);
    await app.openScreen('receipt');
    await app.waitText('Receipt Voucher List');
    await app.sleep(3);
    const row = app.page.locator(`xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="${party}"]])[1]`);
    expect(await row.count(), 'the receipt is in the Receipt Voucher List').toBe(1);
    const text = (await row.innerText()).replace(/\s+/g, ' ');
    expect(text, 'the list shows Inst. Type Cheque').toMatch(/Cheque/i);
    expect(text, 'the list shows Inst. No. 123456').toContain('123456');
  });

  await test.step('(clean-up) Delete the test receipt', async () => {
    await os.deleteReceipt(app, party);
  });

  await os.home(app);
});
