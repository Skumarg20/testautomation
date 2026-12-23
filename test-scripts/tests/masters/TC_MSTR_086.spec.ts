// TC_MSTR_086: Mobile / pincode / credit days / opening balance: zero, negative, non-numeric, very large, odd paise   (P2)
// Source: test-cases/library/masters.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: QA_Num_MSTR_086_<time> (the sheet's QA-<run>-Num); each try is saved under its own
// name QA_Num_MSTR_086_<time>_<n> (a try the app accepts keeps its name), with a new mobile when the mobile is not the
// value under test. The values are typed key by key, as a user types them (a box may block a key while typing).
// Expected (sheet): a non-numeric mobile must not save; negative and non-numeric pincode / credit days are refused or
// blocked while typing; the opening balance keeps its Dr/Cr side and is shown with 2 decimals ("Decimal All." = 2).
// Settings (QA baseline): "Station Required?" = Yes, "Ledger Name Duplicate allowed?" = No; ensured, put back if changed.
// Fields: backend/knowledge/e2e_specs/masters.md (seen live 08-Oct-2026): #txtMobile, #txtPostalCode, #txtCreditDays,
// #txtOpeningBalance, #ddlIsDebitCredit, #btn-Clear (F9); #ddlBalancingMethod (On Account) from opening-balance-entry.md.
// Balancing Method is set to On Account for the opening balance save so that no bill-wise window is involved (the sheet
// does not name a method).
// Company: QA Billing General (sheet).
// Destructive: exploratory - every ledger saved here is deleted at the end (sheet: "delete what you save"); a ledger with
// an opening balance may be refused ("Transaction Available", masters.md NEEDS DECISION 3): then it stays.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';
const SEARCH = 'input[placeholder="Search here.."]';
const ROW = (n: string) => `//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${n}"]]`;
const OPTION = (t: string) => `xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="${t}"]`;
const MODAL = 'ngb-modal-window';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const newMobile = () => `9${Date.now().toString().slice(-9)}`;

type Try = { sel: string; value: string; kept: string; said: string; saved: boolean; name: string };

test('Mobile / pincode / credit days / opening balance: zero, negative, non-numeric, very large, odd paise → non-numeric mobile not saved; negative / non-numeric pincode and credit days refused or blocked; opening keeps Dr and 2 decimals',
  { tag: ['@TC_MSTR_086', '@p2', '@masters', '@ledger', '@boundary'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_086', createsData: true });
  const base = os.freshName('QA_Num_MSTR_086');
  const saved: string[] = [];
  const tries: Try[] = [];
  let n = 0;
  let lastName = '';

  /** One try: a fresh name, Station Others, a new mobile (unless the mobile is tried), the value typed key by key, F10. */
  const tryValue = async (sel: string, value: string, save = true): Promise<Try> => {
    const name = `${base}_${++n}`;
    await app.fill('#txtlegername', name, { note: `Party Name ${name}` });
    await stationOthers(app);
    if (sel !== '#txtMobile') await app.fill('#txtMobile', newMobile(), { note: 'Mobile (valid)' });
    await typeKeys(app, sel, value);
    halt(app);
    const kept = (await app.page.locator(sel).inputValue().catch(() => '')).trim();
    let said = '';
    let ok = false;
    if (save) {
      said = await f10(app);
      halt(app);
      ok = /Saved Successfully/i.test(said);
      if (ok) saved.push(name); else await clearForm(app);
    }
    const t = { sel, value, kept, said, saved: ok, name };
    await app.note(`${sel} typed '${value}' -> box shows '${kept}'` + (save ? `; F10 -> ${said || '(no message)'} (${ok ? 'SAVED' : 'not saved'})` : ''));
    tries.push(t);
    return t;
  };

  try {
    await test.step('1. Log in and open the company', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Station Required? = Yes');
      await app.ensureSetting('Ledger Name Duplicate allowed? = No');
    });

    await test.step('2. Open Master > Accounts Master > Ledger', async () => {
      await ledgerList(app);
    });

    await test.step('3. The "Ledger Master" list opens; press F2 (or click "Create/F2")', async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Party');
      await app.sleep(3);
    });

    await test.step('4. Party Name QA-<run>-Num, Sundry Debtors, Station Others', async () => {
      await app.fill('#txtlegername', base, { note: `Party Name ${base}` });
      await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors' });
      await stationOthers(app);
    });

    await test.step('5. Mobile: try 0, 98765abcde, 12345678901234; press F10 after each', async () => {
      await tryValue('#txtMobile', '0');
      const letters = await tryValue('#txtMobile', '98765abcde');
      await tryValue('#txtMobile', '12345678901234');
      expect(letters.saved && /[^0-9]/.test(letters.kept), 'a non-numeric mobile must not save').toBe(false);
    });

    await test.step('6. Pincode: try 0, -1, ABCDEF', async () => {
      await tryValue('#txtPostalCode', '0');
      const neg = await tryValue('#txtPostalCode', '-1');
      const abc = await tryValue('#txtPostalCode', 'ABCDEF');
      expect(!neg.kept.includes('-') || !neg.saved, 'a negative pincode is refused or blocked while typing').toBe(true);
      expect(!/[A-Za-z]/.test(abc.kept) || !abc.saved, 'a non-numeric pincode is refused or blocked while typing').toBe(true);
    });

    await test.step('7. Credit Days: try -5 and 99999', async () => {
      const neg = await tryValue('#txtCreditDays', '-5');
      await tryValue('#txtCreditDays', '99999');
      expect(!neg.kept.includes('-') || !neg.saved, 'negative credit days are refused or blocked while typing').toBe(true);
    });

    await test.step('8. Opening Balance: try 0, -100, 999999999999 and 10.555 with Dr', async () => {
      // typed and read without saving; the last one (10.555 Dr) is saved in step 9
      for (const v of ['0', '-100', '999999999999']) {
        await typeKeys(app, '#txtOpeningBalance', v);
        halt(app);
        const kept = (await app.page.locator('#txtOpeningBalance').inputValue().catch(() => '')).trim();
        await app.note(`Opening Balance typed '${v}' -> box shows '${kept}'`);
      }
      await clearForm(app);
    });

    await test.step('9. Save the last valid combination and reopen with Edit/F3', async () => {
      lastName = `${base}_${++n}`;
      await app.fill('#txtlegername', lastName, { note: `Party Name ${lastName}` });
      await stationOthers(app);
      await app.fill('#txtMobile', newMobile(), { note: 'Mobile (valid)' });
      await app.select('#ddlBalancingMethod', 'On Account', { note: 'Balancing Method On Account' });
      await typeKeys(app, '#txtOpeningBalance', '10.555');
      await app.select('#ddlIsDebitCredit', 'Dr', { note: 'Dr' });
      const said = await f10(app);
      halt(app);
      expect(said, `${lastName} (opening 10.555 Dr) is saved`).toMatch(/Record Saved Successfully/i);
      saved.push(lastName);
      await ledgerList(app);
      await search(app, lastName);
      await app.click(`xpath=${ROW(lastName)}//div[@col-id="LedgerName"]`, { note: `Row ${lastName}` });
      await app.click(`xpath=${ROW(lastName)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit/F3 ${lastName}` });
      await app.waitText('Modify Party');
      await app.sleep(2);
      halt(app);
      const amount = (await app.page.locator('#txtOpeningBalance').inputValue()).trim();
      const side = await app.page.locator('#ddlIsDebitCredit').evaluate((e) => {
        const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim();
      });
      await app.screenshot('TC_MSTR_086_reopened');
      await app.note(`Reopened: Opening Balance '${amount}' ${side}`);
      expect(side, 'the opening balance keeps its Dr side').toBe('Dr');
      expect(amount.replace(/,/g, ''), 'the opening balance is shown with 2 decimals').toMatch(/^\d+\.\d{2}$/);
      expect(Math.abs(os.num(amount) - 10.555), 'the amount is 10.555 to 2 decimals').toBeLessThanOrEqual(0.005);
      // QUESTION: the Opening Balance list and the reopened form were seen live with 3 decimals ("1,234.500",
      // "400.000", opening-balance-entry.md 08-Oct-2026); the sheet expects 2 decimals ("Decimal All." = 2). Asserted as the sheet says.
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await app.note(`Tries: ${JSON.stringify(tries.map((t) => [t.sel, t.value, t.kept, t.saved]))}`);
      for (const name of saved) {
        await ledgerList(app);
        await search(app, name);
        if (await rowsNamed(app, name)) {
          await app.click(`xpath=${ROW(name)}//div[@col-id="LedgerName"]`, { note: `Row ${name}` });
          await app.click(`xpath=${ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Clean-up: delete ${name}` });
          await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true, note: 'Yes' });
          await app.sleep(3);
        }
      }
      await os.home(app);
    });
  }
});

// ------------------------------------------------------------------------------------------------ local steps

/** Dashboard, then Master > Accounts Master > Ledger (Alt+L): the 'Ledger Master' list. */
async function ledgerList(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Master > Accounts Master > Ledger (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
}

async function stationOthers(app: App): Promise<void> {
  await app.fill('#ddlstation', 'Others', { note: 'Station' });
  await app.sleep(2);
  await app.click(OPTION('Others'), { note: 'Station Others' });
}

/** Empty the box (Ctrl+A, Backspace) and type `value` key by key. */
async function typeKeys(app: App, sel: string, value: string): Promise<void> {
  await app.click(sel, { note: sel });
  await app.press('Control+a', { target: sel });
  await app.press('Backspace', { target: sel });
  for (const ch of value) await app.press(ch, { target: sel, note: `${sel}: type ${value}` });
  await app.sleep(0.5);
}

/** F9 Clear of the Create Party form (after a refused save). */
async function clearForm(app: App): Promise<void> {
  await app.click('#btn-Clear', { note: 'F9 Clear' });
  await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, optional: true, note: 'Yes (when asked)' });
  await app.sleep(1.5);
}

async function search(app: App, name: string): Promise<void> {
  await app.fill(SEARCH, name.trim(), { note: `Search ${name.trim()}` });
  await app.sleep(3);
}

/** Rows of the open list whose Ledger Name is `name` (letter case ignored). */
async function rowsNamed(app: App, name: string): Promise<number> {
  return app.page.evaluate((n) => [...document.querySelectorAll('[role=row] [col-id="LedgerName"]')]
    .filter((c) => !c.closest('.ag-header') && ((c as HTMLElement).innerText || '').trim().toLowerCase() === n.toLowerCase()).length,
  name.trim()).catch(() => 0);
}

/** F10 on the open form; returns the toasts seen (waits up to 8 s for the first one). */
async function f10(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 Save' });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(800);
  return toasts();
}
