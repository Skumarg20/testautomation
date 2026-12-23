// TC_CMAS_010: Non-numeric mobile number stops the ledger save with no message   (P2)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the old AI script (never run): same screens; fresh name; the mobile is typed key by key as a
// user types it, and what the box kept is logged.
// Screens / ids: Ledger Master (Alt+L), Create Party, #txtlegername, #drpAccountGroup, #ddlstation, #txtMobile (the passed
// TC_MSTR_079); the Contact Info tab link by its name.
// Test data: QA_Mob_Party_<ddHHmmss> (the sheet's QA_Mob_Party), mobile 98AB76. Should the app save it (a defect), the
// clean-up deletes it.
// QUESTION: the sheet says per code no alert appears and also that "a silent stop is the defect" (open product question:
// should a message be shown?). Only "not saved" is asserted; any message shown is logged.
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


test('Non-numeric mobile number stops the ledger save with no message → mobile 98AB76, F10 → the ledger is NOT saved (any message is logged)',
  { tag: ['@TC_CMAS_010', '@p2', '@masters', '@ledger'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_010', createsData: true });
  const party = `QA_Mob_Party_${stamp()}`;
  let notes: () => Promise<Note[]> = async () => [];
  try {
    await test.step('1. Open Master > Accounts Master > Ledger (window \'Ledger Master\' list opens)', async () => {
      await app.useCompany(COMPANY);
      await openLedgerList(app);
    });

    await test.step('2. Press F2 (or click Create); the Create Ledger / Create Party form opens on General Info', async () => {
      await newLedger(app);
    });

    await test.step('3-4. In Ledger Name type: QA_Mob_Party; in Account Group pick \'Sundry Debtors\'', async () => {
      await app.fill('#txtlegername', party, { note: `Ledger Name ${party}` });
      await pickAccountGroup(app, 'Sundry D', 'Sundry Debtors');
      await stationOthers(app);       // station is asked for a party (TC_MSTR_079)
    });

    await test.step('5. Open Contact Info; in Mobile type: 98AB76', async () => {
      await app.click('xpath=(//a[normalize-space()="Contact Info"])[1]', { note: 'Contact Info' });
      await app.sleep(1);
      await app.click('#txtMobile', { note: 'Mobile' });
      for (const k of '98AB76') await app.press(k);
      if (!app.failed) await app.note(`Mobile box holds "${await app.page.locator('#txtMobile').first().inputValue()}"`);
    });

    await test.step('6-7. Press F10 or click Save; watch the screen for 10 seconds for any toast or message', async () => {
      notes = watchNotes(app);
      await app.press('F10', { note: 'F10 Save' });
      if (app.failed) return;
      await app.page.waitForTimeout(10000);
      const said = await notes();
      await app.note(`Messages in 10 s: ${said.map((n) => `${n.kind}: ${n.text}`).join(' | ') || '(none: a silent stop)'}`);
      await app.screenshot('TC_CMAS_010');
      expect(said.filter((n) => SAVED.test(n.text)), 'the ledger is NOT saved (no "Record Saved Successfully")').toEqual([]);
    });

    await test.step('8. Press Esc and search the list for QA_Mob_Party', async () => {
      await closeWindow(app);
      await openLedgerList(app);
      await app.fill(SEARCH, party, { note: `Search ${party}` });
      await app.sleep(3);
      if (app.failed) return;
      expect(await ledgerCount(app, party), 'QA_Mob_Party is not in the list').toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteLedgers(app, party);   // only when the app saved it
      await os.home(app);
    });
  }
});
