// TC_CACC_216: Journal Voucher No. is mandatory: a blank number is refused   (P3)
// Rewritten 18-Dec-2026 to the manual-QA review (Need Correction): F10 with a blank Voucher No. must show a validation
// alert and must NOT save; the list and the Day Book must not have it. The old spec only recorded what was stored.
// The checks after the save are soft (all are reported); if the app saves anyway the journal is deleted at the end.
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// The old AI script (never run) used the shared ledger QA_Exp_BankCharges, whose older 150 journals could be read
// instead of this run's; it is overwritten here.
// Test data the script makes itself: expense ledger QA_Exp_C216_<time> (Indirect Expenses; the case's QA_Exp_BankCharges).
// Data notes: company QA GST Billing General (os.COMPANY); the cash ledger is 'Cash Account' (seen live 11-Dec-2026).
// The sheet asks to RECORD what is stored (blank, or a number given): it is written as an annotation; what must hold is
// that the save does not fail and that list, Day Book and Modify show the same value.
// Destructive: creates a ledger and a journal; the journal is deleted at the end.
// Written 16-Dec-2026 from the sheet steps. 21-Dec-2026: line entry with a blank Voucher No. (blocked live 19-Dec) handled in step 4-5.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const VNO = '[formcontrolname="voucherNo"]';
const CASH = 'Cash Account';

/** Masters > Ledger (Alt+L) > F2: a new ledger in the group (steps of tests/accounting/DATA_ACC_contra_ledgers). */
async function createLedger(app: App, name: string, groupTyped: string, groupLabel: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Ledger Master list (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
  await app.press('F2', { note: 'Create ledger' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { note: `Ledger name ${name}` });
  await app.click('#drpAccountGroup');
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', groupTyped);
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a][normalize-space()="${groupLabel}"]`, { note: `Group ${groupLabel}` });
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', groupLabel);
  if (await app.page.locator('#ddlstation').isVisible().catch(() => false)) {
    await app.click('#ddlstation');
    await app.fill('#ddlstation', 'Oth');
    await app.sleep(1.5);
    await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { note: 'Station Others' });
  }
  if (await app.page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', '{{mobile}}');
  await app.press('F10', { note: 'Save the ledger' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await os.home(app);
}

async function pickLedger(app: App, name: string): Promise<void> {
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox"]', name, { insideModal: true, note: `Search ${name}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//ngb-modal-window)[last()]//div[@col-id][normalize-space()="${name}"]`, { insideModal: true, note: `Ledger ${name}` });
  await app.press('Enter');
  await app.sleep(2.5);
}

async function journalList(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('journal');
  await app.waitText('Journal Voucher List');
  await app.sleep(3);
}

test('Journal Voucher No. is mandatory → Journal F2 → clear Voucher No. → Dr new expense 150, Cr Cash Account 150 (Dr = Cr) → F10 → validation alert: Voucher No. is mandatory → journal not saved → not in the Journal Voucher List → not in the Day Book of today',
  { tag: ['@TC_CACC_216', '@p3', '@accounting', '@numbering'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_216', createsData: true });
  const exp = os.freshName('QA_Exp_C216');
  const row = `xpath=(//div[@role="row"][contains(.,"${exp}")][contains(.,"150.00")])[1]`;
  let said = '';
  let autoNo = '';
  let gridBlocked = false;

  await test.step('Test data: a fresh expense ledger for this run (the case\'s QA_Exp_BankCharges)', async () => {
    await app.useCompany(os.COMPANY);
    await createLedger(app, exp, 'Indirect', 'Indirect Expenses');
  });

  await test.step('1-2. Go to Accounting Trans. > Journal; click Create or press F2 to open a new Journal Voucher', async () => {
    await journalList(app);
    await app.press('F2', { note: 'Create' });
    await app.waitText('Journal Voucher');
    await app.sleep(2);
    await app.press('Escape', { optional: true, ifText: 'Ledger Master', note: 'Close the account list that opens by itself' });
  });

  await test.step('3. Clear the Voucher No. field and leave it blank', async () => {
    // the number may be filled a moment after the form opens: up to 6 s
    for (let t = 0; t < 12 && !autoNo; t++) {
      autoNo = (await app.page.locator(VNO).first().inputValue().catch(() => '')).trim();
      if (!autoNo) await app.page.waitForTimeout(500);
    }
    await app.note(`Voucher No. given on Create: '${autoNo}'`);
    await app.click(VNO, { note: 'Voucher No.' });
    await app.press('Control+A', { target: VNO });
    await app.press('Backspace', { target: VNO });
    await app.sleep(1.5);
    await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="No" or normalize-space()="Cancel" or contains(@class,"close")]',
      { optional: true, insideModal: true, note: 'Dismiss a number prompt (if one opened)' });
    await app.assertValue(VNO, '', { note: 'Voucher No. blank' });
  });

  await test.step('4-5. First entry Dr QA_Exp_BankCharges 150; second entry Cr Cash 150', async () => {
    // live 19-Dec-2026: with the Voucher No. blank (red '!') the Account cell opened no ledger list, so no line could be
    // entered in the review's order. The review's order is tried first; if the grid is still blocked, that is recorded,
    // the number given on Create is put back only to type the lines, and the box is cleared again in step 6, so F10
    // (step 7) is still pressed with a blank Voucher No. as the review asks.
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="ledgerLinkID"])[1]', { optional: true, note: 'Account of line 1 (Voucher No. blank)' });
    await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the account list' });
    await app.sleep(2.5);
    if (await os.seen(app, 'Ledger Master')) {
      await app.press('Escape', { note: 'Close the account list (opened with a blank Voucher No.)' });
      await app.sleep(1);
    } else {
      gridBlocked = true;
      await app.screenshot('TC_CACC_216_grid_blocked_blank_vno');
      // live 21-Dec-2026 (login 2, new company): Create gave no number; a test number is typed then, only for the lines
      const tmpNo = autoNo || `QA216${Date.now() % 1000000}`;
      await app.note(`with the Voucher No. blank the Account cell opens no ledger list (grid blocked); number '${tmpNo}' (${autoNo ? 'given on Create' : 'test number, none given on Create'}) is typed only to enter the lines`);
      test.info().annotations.push({ type: 'blank Voucher No.', description: `line entry blocked while Voucher No. is blank; lines typed with '${tmpNo}', then the number cleared before F10` });
      await app.fill(VNO, tmpNo, { note: `Voucher No. ${tmpNo} (only to type the lines)` });
      await app.press('Tab', { target: VNO });
      await app.sleep(1.5);
    }
    // live 19-Dec-2026: the Cr./Dr. cell is a native <select> (keys are lost in its drop-down): each line sets it directly,
    // then Space on the Account cell opens the account list; a pre-filled balancing amount is not typed again
    for (const [row, side, ledger] of [[0, 'Dr', exp], [1, 'Cr', CASH]] as const) {
      await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="creditOrDebit"])[1]`, { optional: true, note: `Cr/Dr of line ${row + 1}` });
      const cd = app.page.locator(`xpath=(//div[@row-index="${row}"]//div[@col-id="creditOrDebit"])[1]//select`);
      if (await cd.count()) { await cd.selectOption({ label: side }); await cd.press('Enter').catch(() => undefined); }
      await app.sleep(1.5);
      if (!(await os.seen(app, 'Ledger Master'))) {
        await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="ledgerLinkID"])[1]`, { optional: true, note: `Account of line ${row + 1}` });
        await app.press('Space', { optional: true, unlessText: 'Ledger Master', note: 'Open the account list' });
        await app.sleep(2);
        if (!(await os.seen(app, 'Ledger Master'))) {
          // live 19-Dec-2026: with the Voucher No. blank (red '!' on the box) a click on the Account cell opened no editor:
          // the cell is double-clicked and Space is sent to its own box; what the screen shows is logged
          await app.note(`no account list after Space; focus: ${await app.page.evaluate(() => (document.activeElement as HTMLElement | null)?.id || document.activeElement?.tagName || '')}; Voucher No. title: ${await app.page.locator(VNO).first().getAttribute('title').catch(() => '')}`);
          await app.dblclick(`xpath=(//div[@row-index="${row}"]//div[@col-id="ledgerLinkID"])[1]`, { optional: true, note: `Account of line ${row + 1} (double-click)` });
          await app.sleep(1);
          await app.press('Space', { target: `#txt-ledgerLinkID-${row}`, optional: true, unlessText: 'Ledger Master', note: 'Open the account list' });
          await app.screenshot(`TC_CACC_216_line${row + 1}_account`);
        }
      }
      await pickLedger(app, ledger);
      const col = side === 'Dr' ? 'drAmount' : 'crAmount';
      if (!(await app.page.locator(`#txt-${col}-${row}:visible`).count())) {
        await app.click(`xpath=(//div[@row-index="${row}"]//div[@col-id="${col}"])[1]`, { note: `${side} amount of line ${row + 1}` });
        await app.sleep(1);
      }
      const box = `#txt-${col}-${row}`;
      if (os.num(await app.page.locator(box).first().inputValue().catch(() => '')) !== 150) await app.fill(box, '150', { note: `${side} 150` });
      await app.press('Enter', { target: box, note: `${side} 150` });
      await app.sleep(2);
    }
  });

  await test.step('6. Verify that the Debit and Credit amounts are equal', async () => {
    await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="drAmount" and contains(.,"150.00")]', { note: 'Dr 150.00' });
    await app.assertVisible('xpath=//div[@row-index="1"]//div[@col-id="crAmount" and contains(.,"150.00")]', { note: 'Cr Cash 150.00' });
    if (gridBlocked) {
      await app.click(VNO, { note: 'Voucher No.' });
      await app.press('Control+A', { target: VNO });
      await app.press('Backspace', { target: VNO, note: 'Clear the Voucher No. again before the save' });
      await app.sleep(1.5);
    }
    await app.assertValue(VNO, '', { note: 'Voucher No. still blank before the save' });
  });

  await test.step('7. Press F10 or click on Save', async () => {
    const toasts = os.watchToasts(app);
    await app.press('F10', { note: 'Save' });
    for (let t = 0; t < 16 && !(await toasts()) && !(await os.seen(app, 'Select Format')); t++) await app.sleep(0.5);
    await app.sleep(1.5);
    said = `${await toasts()} ${await om.windowsText(app)}`.replace(/\s+/g, ' ').trim();
    // live 21-Dec-2026: no toast or window; the box turns yellow with a red '!' marker. Its tooltip / title is the
    // field's validation message: the marker is hovered and what it says is read too (shown as 'field marker: ...')
    const marker = await app.page.evaluate((sel) => {
      const inp = document.querySelector(sel) as HTMLElement | null;
      const box = inp?.parentElement;
      if (!inp || !box) return { text: '', id: '' };
      const own = [inp, ...box.querySelectorAll('*')].map((e) => [e.getAttribute('title'), e.getAttribute('data-original-title'), e.getAttribute('aria-label'), e.getAttribute('ngbtooltip'), e.getAttribute('data-tooltip')].filter(Boolean).join(' ')).join(' ');
      const icon = [...box.querySelectorAll('*')].find((e) => e !== inp && (e as HTMLElement).getClientRects().length && /error|invalid|warn|exclam|danger|alert/i.test(`${(e as HTMLElement).className?.toString?.() || ''} ${e.tagName}`));
      if (icon && !icon.id) icon.id = 'qa216marker';
      return { text: own.replace(/\s+/g, ' ').trim(), id: icon ? icon.id : '' };
    }, VNO);
    let tip = marker.text;
    if (marker.id) {
      await app.page.locator(`#${marker.id}`).hover().catch(() => undefined);
      await app.sleep(1);
      tip += ' ' + (await app.page.locator('ngb-tooltip-window, .tooltip.show, .mat-tooltip, .mdc-tooltip, [role="tooltip"]').allInnerTexts().catch(() => [] as string[])).join(' ');
    }
    tip = tip.replace(/\s+/g, ' ').trim();
    await app.note(`Voucher No. field marker after F10: ${tip || '(no text)'}; box classes: ${await app.page.locator(VNO).first().getAttribute('class').catch(() => '')}`);
    if (tip) said = `${said} field marker: ${tip}`.trim();
    await app.note(`Save with a blank Voucher No.: ${said || '(no message)'}`);
    await app.screenshot('TC_CACC_216_save_blank_vno');
  });

  await test.step('8-9. The system shows a validation alert that the Voucher No. is mandatory; the Journal Voucher is not saved', async () => {
    expect.soft(said, 'a validation alert says the Voucher No. is mandatory').toMatch(/voucher\s*no/i);
    expect.soft(said, 'the journal is not saved').not.toMatch(/Saved Successfully|Select Format/i);
    await app.click('role=button:Close', { insideModal: true, optional: true });
    await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnYes"]', { optional: true, insideModal: true, note: 'OK on the alert' });
    await app.sleep(1);
    await os.leave(app);
  });

  await test.step('10. Verify that no new entry is created in the Journal Voucher List', async () => {
    await journalList(app);
    const n = await app.page.locator(row).count();
    expect.soft(n, 'no journal of 150 for the test ledger in the Journal Voucher List').toBe(0);
  });

  await test.step("11-12. Open Report > Day Book, select today's date; the unsaved Journal Voucher is not in the Day Book", async () => {
    await os.home(app);
    await app.goto('/report/daybook/db-default');   // Report > Accounts Report > Day Book (opens on today)
    await app.sleep(5);
    await app.screenshot('TC_CACC_216_daybook');
    expect.soft(await app.page.locator(row).count(), 'the journal is not in the Day Book of today').toBe(0);
  });

  // clean-up: if the app saved the journal anyway (app bug), delete it so other runs are not touched
  await journalList(app);
  if (await app.page.locator(row).count()) {
    await app.click(`${row}//div[@col-id][1]`, { note: 'The journal of 150 (saved with a blank number)' });
    await app.press('Enter', { note: 'Open the voucher' });
    await app.sleep(4);
    await app.click('role=button:Del Delete', { note: 'Delete' });
    await app.waitText('Are you sure you want to delete the selected Record?');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
  }
  await os.home(app);
});
