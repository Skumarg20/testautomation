// TC_CMAS_011: PAN is filled from the GSTIN and state code taken from its first two digits   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (no steps) + backend/config/case_details.json (the sheet steps below,
// word for word).
// Screens / ids: Create Party as the passed TC_MSTR_079 (#txtlegername, #ddlstation, #txtMobile, #ddlLedgerType,
// #txtGSTNo + Tab); PAN #txtPANNo and State #ddlStateLinkID (backend/locators/metadata.json, createledger.component.html);
// reopen by the row's Edit (Grideditbtn*) as the passed TC_MSTR_063 ("Modify Party" as lib/testData).
// Test data the script makes itself: QA_Gst_Party_<ddHHmmss> (the sheet's QA_Gst_Party) with a made-up test GSTIN for
// state 07: 07 + PAN AAAAA<4 digits>A + 1Z + check character (lib/testData.gstin; the 4 digits change per run so an
// earlier run's party never holds the same GSTIN). Not a real business. Clean-up deletes the party.
// Expected values are derived from that GSTIN: PAN = its characters 3-12, state code = its first two digits (07, Delhi).
// Destructive: creates one ledger in QA Billing General and deletes it again.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { gstin } from '../../lib/testData';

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


/** PAN and State shown on the open party form. */
async function panAndState(app: App): Promise<{ pan: string; state: string }> {
  return {
    pan: (await app.page.locator('#txtPANNo').first().inputValue().catch(() => '')).trim(),
    state: (await app.page.locator('#ddlStateLinkID').first().inputValue().catch(() => '')).trim(),
  };
}

test('PAN is filled from the GSTIN and state code taken from its first two digits → registered party, GSTIN 07... → PAN = GSTIN characters 3-12, State 07 (Delhi), both kept after save and reopen',
  { tag: ['@TC_CMAS_011', '@p2', '@masters', '@ledger', '@gst'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_011', createsData: true });
  const s = stamp();
  const party = `QA_Gst_Party_${s}`;
  const g = gstin('07', `AAAAA${s.slice(4, 8)}A`);
  const pan = g.slice(2, 12);                  // characters 3-12
  const STATE_07 = /(^|\D)07(\D|$)|Delhi/i;     // state code 07 = Delhi
  try {
    await test.step('1. Open Master > Accounts Master > Ledger (window \'Ledger Master\' list opens)', async () => {
      await app.useCompany(COMPANY);
      await openLedgerList(app);
    });

    await test.step('2. Press F2 (or click Create); the Create Ledger / Create Party form opens on General Info', async () => {
      await newLedger(app);
    });

    await test.step('3-4. In Ledger Name type: QA_Gst_Party; in Account Group pick \'Sundry Debtors\'', async () => {
      await app.fill('#txtlegername', party, { note: `Ledger Name ${party}` });
      await pickAccountGroup(app, 'Sundry D', 'Sundry Debtors');
      await stationOthers(app);
      await app.fill('#txtMobile', '{{mobile}}', { note: 'Mobile (test number)' });
    });

    await test.step('5. Open GST / Tax Details; in Ledger Type pick the registered (Regular) type', async () => {
      await app.click('xpath=(//a[contains(normalize-space(),"GST")][contains(normalize-space(),"Tax")])[1]', { optional: true, note: 'GST / Tax Details (when it is a tab)' });
      await app.sleep(1);
      const opt = await app.page.locator('#ddlLedgerType').first().evaluate((e) =>
        [...(e as HTMLSelectElement).options].map((o) => o.text.trim()).find((t) => /^(regular|registered)/i.test(t)) || '').catch(() => '');
      await app.note(`Ledger Type option for a registered party: "${opt}"`);
      await app.select('#ddlLedgerType', opt || 'Registered', { note: `Ledger Type ${opt || 'Registered'}` });
      await app.sleep(1);
    });

    await test.step('6. In GSTIN type the test GSTIN and press Tab', async () => {
      await app.click('#txtGSTNo');
      await app.press('Control+a');
      await app.fill('#txtGSTNo', g, { note: `GSTIN ${g}` });
      await app.press('Tab', { target: '#txtGSTNo' });
      await app.sleep(2);
    });

    await test.step('7. Read PAN and State', async () => {
      if (app.failed) return;
      const now = await panAndState(app);
      await app.note(`PAN "${now.pan}", State "${now.state}"`);
      expect(now.pan, `PAN shows characters 3-12 of the GSTIN (${pan})`).toBe(pan);
      expect(now.state, 'State code is 07 (Delhi)').toMatch(STATE_07);
    });

    await test.step('8. Press F10 or click Save', async () => {
      const notes = watchNotes(app);
      await app.press('F10', { note: 'F10 Save' });
      if (app.failed) return;
      expect(await waitNote(app, notes, SAVED), "'Record Saved Successfully'").toBeTruthy();
      await closeWindow(app);
    });

    await test.step('9. Reopen QA_Gst_Party with F3; read PAN and State again', async () => {
      await openLedgerList(app);
      await app.fill(SEARCH, party, { note: `Search ${party}` });
      await app.sleep(3);
      await app.click(`xpath=${ledgerRow(party)}`, { note: `Row ${party}` });
      await app.click(`xpath=${ledgerRow(party)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit (F3) ${party}` });
      await app.waitText('Modify Party');
      await app.sleep(2);
      await app.click('xpath=(//a[contains(normalize-space(),"GST")][contains(normalize-space(),"Tax")])[1]', { optional: true, note: 'GST / Tax Details (when it is a tab)' });
      if (app.failed) return;
      const again = await panAndState(app);
      expect(again.pan, 'PAN kept on reopen').toBe(pan);
      expect(again.state, 'State 07 (Delhi) kept on reopen').toMatch(STATE_07);
      expect((await app.page.locator('#txtGSTNo').first().inputValue()).trim(), 'GSTIN kept').toBe(g);
      await closeWindow(app);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteLedgers(app, party);
      await os.home(app);
    });
  }
});
