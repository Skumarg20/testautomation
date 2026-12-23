// TC_CMAS_012: Mobile Number Mandatory in Ledger = Yes makes mobile required   (P2)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the old AI script (never run): same setting; fresh names, toasts watched per save, both
// ledgers deleted, the setting put back by the fixture.
// Setting: Control Room 'Mobile Number Mandatory in Ledger' (CR 4552; QA baseline Yes) = Yes, later No (step 8), set with
// app.setSetting; the fixture teardown puts the old value back.
// Test data the script makes itself: QA_NoMob_<ddHHmmss> and QA_NoMob2_<ddHHmmss> (Sundry Debtors, station Others); the
// mobile typed in step 7 is a generated test number (the sheet's 9000000001 is an example; a fixed number could clash
// with the mobile of an earlier run's ledger). Clean-up deletes both ledgers.
// QUESTION: the message for a missing mobile is UNVERIFIED (sheet refs); "save refused" is asserted as no "Record Saved
// Successfully" and the form still open; the message / highlighted field is logged.
// Destructive: creates two ledgers in QA Billing General and deletes them again; changes one setting (put back).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';
const M = 'ngb-modal-window';
const SEARCH = 'input[placeholder="Search here.."]';
const YES = `${M} #btnYes >> visible=true`;

type Note = { kind: string; text: string };
/** Toasts (.notifier__notification) shown from now on, with their kind (success / warning / error, from the class). */
function watchNotes(app: App): () => Promise<Note[]> {
  const page = app.page;
  const armed = page.evaluate(() => {
    const w = window as unknown as { __m5N?: { kind: string; text: string }[]; __m5O?: MutationObserver };
    document.querySelectorAll('.notifier__notification').forEach((e) => e.setAttribute('data-m5old', '1'));
    w.__m5N = [];
    w.__m5O?.disconnect();
    const grab = () => document.querySelectorAll('.notifier__notification:not([data-m5old])').forEach((e) => {
      const text = ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      const kind = (/notifier__notification--(\w+)/.exec(String(e.className)) || [])[1] || '';
      if (text && !w.__m5N!.some((x) => x.text === text)) w.__m5N!.push({ kind, text });
    });
    w.__m5O = new MutationObserver(grab);
    w.__m5O.observe(document.body, { childList: true, subtree: true });
  }).catch(() => undefined);
  return async () => {
    await armed;
    return (await page.evaluate(() => (window as unknown as { __m5N?: { kind: string; text: string }[] }).__m5N || []).catch(() => [])) as Note[];
  };
}
/** The first toast matching `re` within `ms` (undefined when none came). */
async function waitNote(app: App, read: () => Promise<Note[]>, re: RegExp, ms = 10000): Promise<Note | undefined> {
  for (let t = 0; t <= ms; t += 250) {
    const hit = (await read()).find((n) => re.test(n.text));
    if (hit) return hit;
    await app.page.waitForTimeout(250);
  }
  return undefined;
}
/** Text of the open windows (an alert can be a window, not a toast). */
async function windowsText(app: App): Promise<string> {
  return (await app.page.locator(`${M}:visible`).allInnerTexts().catch(() => [] as string[])).join(' | ').replace(/\s+/g, ' ');
}

/** A name no other run uses: <prefix><ddHHmmss>. */
function stamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

/** Leave the open window with Esc (answers Yes when it asks to close). */
async function closeWindow(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc' });
  await app.sleep(1.5);
  await app.click(YES, { optional: true, insideModal: true, note: 'Close? Yes (when asked)' });
  await app.sleep(1);
}

/** Type `text` in the list's Search box. */
async function searchList(app: App, text: string): Promise<void> {
  await app.fill(SEARCH, text, { note: `Search ${text}` });
  await app.sleep(2.5);
}

const ledgerRow = (name: string) => `//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${name}"]]`;
const ledgerCount = (app: App, name: string) => app.page.locator(`xpath=${ledgerRow(name)}`).count();
const SAVED = /Record Saved Successfully/i;

/** Master > Accounts Master > Ledger ("Ledger Master", Alt+L as the passed TC_MSTR_062/063/079). */
async function openLedgerList(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Master > Accounts Master > Ledger (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(3);
}

/** F2 in the Ledger Master: the Create Party form (General Info). */
async function newLedger(app: App): Promise<void> {
  await app.press('F2', { note: 'Create (F2)' });
  await app.waitText('Create Party');
  await app.sleep(3);
}

/** Account Group typeahead (#drpAccountGroup): type `typed`, click the option `option` (as the passed TC_MSTR_062). */
async function pickAccountGroup(app: App, typed: string, option: string): Promise<void> {
  await app.click('#drpAccountGroup', { note: 'Account Group' });
  await app.press('Control+a');
  for (const k of typed) await app.press(k);
  await app.sleep(2.5);
  await app.click(`xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="${option}"]`, { note: `Account Group ${option}` });
  await app.sleep(1.5);
  await app.assertValue('#drpAccountGroup', option);
}

/** Station Others (as the passed TC_MSTR_079). */
async function stationOthers(app: App): Promise<void> {
  await app.fill('#ddlstation', 'Others', { note: 'Station' });
  await app.sleep(2);
  await app.click('xpath=//*[@role="listbox"]//*[@role="option" and normalize-space()="Others"]', { note: 'Station Others' });
}

/** A party ledger: name, Sundry Debtors, station Others, a test mobile (unless `mobile` is false), F10. Toasts returned. */
async function saveParty(app: App, name: string, opts: { mobile?: boolean } = {}): Promise<() => Promise<Note[]>> {
  await newLedger(app);
  await app.fill('#txtlegername', name, { note: `Ledger Name ${name}` });
  await pickAccountGroup(app, 'Sundry D', 'Sundry Debtors');
  await stationOthers(app);
  if (opts.mobile !== false) await app.fill('#txtMobile', '{{mobile}}', { note: 'Mobile (test number)' });
  const notes = watchNotes(app);
  await app.press('F10', { note: 'F10 Save' });
  return notes;
}

/** Clean-up: delete every ledger row named exactly `name` (Delete, "Are you sure you want to delete" Yes). */
async function deleteLedgers(app: App, name: string): Promise<void> {
  await openLedgerList(app);
  await app.fill(SEARCH, name, { note: `Search ${name}` });
  await app.sleep(3);
  for (let i = 0; i < 4 && (await ledgerCount(app, name)); i++) {
    await app.click(`xpath=(${ledgerRow(name)})[1]`, { note: `Row ${name}` });
    await app.click(`xpath=(${ledgerRow(name)})[1]//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
    await app.waitText('Are you sure you want to delete');
    await app.click(YES, { insideModal: true, note: 'Yes' });
    await app.sleep(3);
    if (app.failed) return;
  }
}


test('Mobile Number Mandatory in Ledger = Yes makes mobile required → no mobile: save refused; with a mobile: saved; with the setting No: saved without a mobile',
  { tag: ['@TC_CMAS_012', '@p2', '@masters', '@ledger', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_012', createsData: true });
  const s = stamp();
  const one = `QA_NoMob_${s}`;
  const two = `QA_NoMob2_${s}`;
  let notes: () => Promise<Note[]> = async () => [];
  try {
    await test.step('1. Open Master > Accounts Master > Ledger (window \'Ledger Master\' list opens)', async () => {
      await app.useCompany(COMPANY);
      await app.setSetting('Mobile Number Mandatory in Ledger = Yes');    // precondition (put back after the test)
      await openLedgerList(app);
    });

    await test.step('2-5. Press F2: Create Party; Ledger Name QA_NoMob; Account Group \'Sundry Debtors\'; leave Mobile empty', async () => {
      await newLedger(app);
      await app.fill('#txtlegername', one, { note: `Ledger Name ${one}` });
      await pickAccountGroup(app, 'Sundry D', 'Sundry Debtors');
      await stationOthers(app);
      if (!app.failed) expect(await app.page.locator('#txtMobile').first().inputValue(), 'Mobile is empty').toBe('');
    });

    await test.step('6. Press F10 or click Save; note the message / highlighted field', async () => {
      notes = watchNotes(app);
      await app.press('F10', { note: 'F10 Save' });
      if (app.failed) return;
      await app.page.waitForTimeout(5000);
      const said = await notes();
      const invalid = await app.page.locator('#txtMobile.ng-invalid').count();
      await app.note(`Message: ${said.map((n) => `${n.kind}: ${n.text}`).join(' | ') || '(no toast)'}; Mobile marked invalid: ${invalid > 0}`);
      await app.screenshot('TC_CMAS_012_no_mobile');
      expect(said.filter((n) => SAVED.test(n.text)), 'with Yes: save refused while Mobile is empty').toEqual([]);
      await expect(app.page.locator('#txtlegername').first(), 'the form is still open with the name').toHaveValue(one);
    });

    await test.step('7. Type a Mobile and press F10 again', async () => {
      await app.fill('#txtMobile', '{{mobile}}', { note: 'Mobile (test number)' });
      notes = watchNotes(app);
      await app.press('F10', { note: 'F10 Save' });
      if (app.failed) return;
      expect(await waitNote(app, notes, SAVED), "with a mobile entered: 'Record Saved Successfully'").toBeTruthy();
      await closeWindow(app);
    });

    await test.step('8. Set the setting to No; create QA_NoMob2 without a mobile and press F10', async () => {
      await app.setSetting('Mobile Number Mandatory in Ledger = No');
      await openLedgerList(app);
      notes = await saveParty(app, two, { mobile: false });
      if (app.failed) return;
      expect(await waitNote(app, notes, SAVED), 'with No: QA_NoMob2 saves without a mobile').toBeTruthy();
      await closeWindow(app);
      await openLedgerList(app);
      await app.fill(SEARCH, two, { note: `Search ${two}` });
      await app.sleep(3);
      if (app.failed) return;
      expect(await ledgerCount(app, two), 'QA_NoMob2 is listed').toBe(1);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteLedgers(app, two);
      await deleteLedgers(app, one);
      await os.home(app);
    });
  }
});
