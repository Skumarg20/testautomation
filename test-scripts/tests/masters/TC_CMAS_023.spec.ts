// TC_CMAS_023: Set a party Credit Limit from Others > Credit Limit > Add Details   (P1)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Company: the sheet's "QA Billing General (any trade works)" -> QA GST Billing General (os.COMPANY). User: the QA login
// (Supervisor / admin rights, 'Allow to Manage Party Credit Limits').
// Test data the script makes itself: a NEW debtor QA_Credit_Party_CMAS_023_<time> (the sheet's QA_Credit_Party), made
// from 'Select Party' of an unsaved sale bill (outstandingMoreSteps.newParty, live-verified by FE_OS_010); deleted at the end.
// Screens NOT seen live: Others tab > Credit Limit > '+ Add Details' window (careportal 307274 / 309022: Credit Limit,
// Credit Limit Action Only Indicate / Follow Strictly / Stop Billing, Update / F10 twice); fields found by their labels.
// Expected toast: careportal wording 'Record Uploaded Sucessfully' / 'Record Updated Successfully' - either is accepted.
// Destructive: creates and changes one ledger; it is deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as oms from '../../lib/outstandingMoreSteps';

// ------------------------------------------------------------------------------------------------ local steps: ledger

const SEARCH = 'input[placeholder="Search here.."]';
const ROW = (n: string) => `//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${n}"]]`;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const newMobile = () => `9${Date.now().toString().slice(-9)}`;

/** Dashboard, then Master > Accounts Master > Ledger (Alt+L): the 'Ledger Master' list. */
async function ledgerList(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Master > Accounts Master > Ledger (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
}

/** Type the name in the list's search box (the matching rows move to the top: e2e_specs/masters.md). */
async function search(app: App, name: string): Promise<void> {
  await app.fill(SEARCH, name, { note: `Search ${name}` });
  await app.sleep(3);
}

/** Ledger list -> search -> click the row -> its Edit/F3 icon: 'Modify Party' is open (as testData.openLedgerEdit, live 15-Dec-2026). */
async function openModify(app: App, name: string): Promise<void> {
  await ledgerList(app);
  await search(app, name);
  await app.click(`xpath=${ROW(name)}//div[@col-id="LedgerName"]`, { note: `Select the row ${name}` });
  await app.click(`xpath=${ROW(name)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit/F3 ${name}` });
  await app.waitText('Modify Party');
  await app.sleep(2);
  await app.assertValue('#txtlegername', name, { note: `Modify Party is ${name}` });
}

/** F10 on the open ledger form; returns the toasts seen (waits up to 8 s for the first one). */
async function f10(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 Save / Update' });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(800);
  return toasts();
}

/** Text of the selected option of a <select>. */
async function selectedText(app: App, sel: string): Promise<string> {
  return ((await app.page.locator(sel).first().evaluate((e) => {
    const s = e as HTMLSelectElement; return s.options[s.selectedIndex]?.text || '';
  }).catch(() => '')) || '').trim();
}

/** Clean-up: delete the ledger when it is listed (row Delete icon -> Confirmation Yes). */
async function deleteLedger(app: App, name: string): Promise<void> {
  await ledgerList(app);
  await search(app, name);
  if (!(await app.page.locator(`xpath=${ROW(name)}`).count())) return;
  await app.click(`xpath=${ROW(name)}//div[@col-id="LedgerName"]`, { note: `Row ${name}` });
  await app.click(`xpath=${ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.waitText('Are you sure you want to delete');
  await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, note: 'Yes' });
  await app.sleep(3);
}

// ------------------------------------------------------------------------------------------------ local steps: ledger Others tab
// NOT seen live: the Others tab and its '+ Add Details' sub-windows (careportal 307274 / 309022 / 308689 / 307116 /
// 296960 name them; backend/knowledge/accounts.yaml lists the sub-window buttons btnOthers, btnLimit, btnRates, btnDiscounts).
// Fields of a sub-window are found by the label text in front of them.

const WIN = '(//ngb-modal-window)[last()]';
/** The first <tag> after the label text `label` in the open sub-window. */
const winField = (label: string, tag = 'input') =>
  `xpath=(${WIN}//*[starts-with(normalize-space(text()),"${label}")]/following::${tag}[1])[1]`;

/** Click the Others tab of the open ledger form. */
async function othersTab(app: App): Promise<void> {
  await app.click('xpath=(//*[@id="btnOthers"] | //a[normalize-space()="Others"] | //button[normalize-space()="Others"])[1]', { note: 'Others tab' });
  await app.sleep(1.5);
}

/** '+ Add Details' of the row `label` in the Others tab: its sub-window opens. */
async function addDetails(app: App, label: string): Promise<void> {
  await app.click(`xpath=(//*[starts-with(normalize-space(text()),"${label}")]/following::*[self::button or self::a][contains(normalize-space(),"Add Details")])[1]`,
    { note: `${label}: + Add Details` });
  await app.sleep(2);
}

/** Update / Save of the open sub-window (careportal: "Update (F10) in the window"). */
async function winUpdate(app: App): Promise<void> {
  await app.click(`xpath=(${WIN}//button[contains(normalize-space(),"Update") or contains(normalize-space(),"Save")])[1]`, { insideModal: true, note: 'Sub-window: Update' });
  await app.sleep(2);
}

/** Type a value in a sub-window field (Ctrl+A first). */
async function winFill(app: App, label: string, value: string | number): Promise<void> {
  const f = winField(label);
  await app.click(f, { insideModal: true, note: label });
  await app.press('Control+a', { target: f });
  await app.fill(f, value, { insideModal: true, note: `${label} = ${value}` });
}

/** Value of a sub-window input. */
async function winValue(app: App, label: string): Promise<string> {
  return ((await app.page.locator(winField(label)).first().inputValue().catch(() => '')) || '').trim();
}

const LIMIT = 5000;
const ACTION = 'Only Indicate';

test('Set a party Credit Limit from Others > Credit Limit > Add Details → new debtor → F3 → Others → Credit Limit + Add Details → 5000, Only Indicate → Update twice → saved → reopened window shows 5000 / Only Indicate',
  { tag: ['@TC_CMAS_023', '@p1', '@masters', '@ledger', '@credit-limit'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_023', createsData: true });
  const party = os.freshName('QA_Credit_Party_CMAS_023');

  try {
    await test.step('1. Open Master > Accounts Master > Ledger', async () => {
      await app.useCompany(os.COMPANY);
      await oms.newParty(app, party);   // precondition: party QA_Credit_Party (Sundry Debtors)
      await ledgerList(app);
    });

    await test.step('2. Type QA_Credit_Party in the search box and select the row', async () => {
      await search(app, party);
      await app.click(`xpath=${ROW(party)}//div[@col-id="LedgerName"]`, { note: `Select the row ${party}` });
    });

    await test.step('3. Press F3 (or click the Edit icon); the Modify Ledger window opens', async () => {
      await app.click(`xpath=${ROW(party)}//button[starts-with(@id,"Grideditbtn")]`, { note: 'Edit icon (F3)' });
      await app.waitText('Modify Party');
      await app.sleep(2);
      await app.assertValue('#txtlegername', party);
    });

    await test.step('4. Click the Others tab', async () => {
      await othersTab(app);
    });

    await test.step("5. In Credit Limit click '+ Add Details'", async () => {
      await addDetails(app, 'Credit Limit');
      await app.waitText('Credit Limit Action');
    });

    await test.step('6. Enter Credit Limit amount 5000', async () => {
      await winFill(app, 'Credit Limit', LIMIT);
    });

    await test.step('7. Credit Limit Action: Only Indicate', async () => {
      await app.select(winField('Credit Limit Action', 'select'), ACTION, { insideModal: true, note: `Credit Limit Action ${ACTION}` });
    });

    await test.step('8. Click Update (F10) in the window', async () => {
      await winUpdate(app);
    });

    await test.step('9. Click Update (F10) on the ledger', async () => {
      const said = await f10(app);
      halt(app);
      expect(said, "Save toast appears ('Record Uploaded Sucessfully' / 'Record Updated Successfully')").toMatch(/Record (Updated|Uploaded) Suc+es+ful+y/i);
    });

    await test.step('10. Reopen the ledger: Others > Credit Limit > Add Details', async () => {
      await openModify(app, party);
      await othersTab(app);
      await addDetails(app, 'Credit Limit');
      await app.waitText('Credit Limit Action');
      const limit = await winValue(app, 'Credit Limit');
      const action = await selectedText(app, winField('Credit Limit Action', 'select'));
      halt(app);
      await app.screenshot('TC_CMAS_023');
      expect(os.num(limit), 'The reopened window shows Credit Limit 5000').toBe(LIMIT);
      expect(action, 'and action Only Indicate').toBe(ACTION);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await deleteLedger(app, party);
      await os.home(app);
    });
  }
});
