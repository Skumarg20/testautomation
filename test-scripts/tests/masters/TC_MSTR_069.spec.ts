// TC_MSTR_069: Create a customer ledger with only mandatory fields (name, account group Sundry Debtors, station if enabled) and Save   (P2; scenario MS-02)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it did not check the red asterisks, the cleared form after
// the save, the Station column or the sale-bill party picker.
// Test data the script makes itself: a NEW customer QA_Cust_069_<time> (the sheet's QA-<run>-Cust), Station Others, a
// fresh 10-digit mobile.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's "QA Billing General", any QA trade company works).
// Preconditions "Station Required?" = Yes and "Ledger Name Duplicate allowed?" = No (QA baseline) are made sure with
// ensureSetting and put back by the fixture. The asterisk is looked for in the label of each field (no id recorded).
// Destructive: creates one ledger in the QA company; it is deleted at the end (the sheet: "delete it after the test").
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';

// ---------------------------------------------------------------- local helpers (no lib helper covers these master screens)
// Selectors: backend/knowledge/e2e_specs/ledger-master-crud.md + masters.md (Account Group List, Create / Modify Account
// Group #txtGroupName / #drpAccountGroup (Under Group) / #drpProhibited / #btn-Save / #btn-Update, Ledger Master, Create /
// Modify Party, row buttons "Edit/F3" / "Delete", confirmation "Are you sure you want to delete the selected Record?",
// toasts notifier__notification--{success,warning,error}: seen live 08-Oct-2026). Ledger Master create = the live-passing
// accounting/DATA_ACC_contra_ledgers.spec.ts; ledger Edit = lib/testData.ts openLedgerEdit (live 15-Dec-2026).
const YES = 'ngb-modal-window #btnYes >> visible=true';
const NO = 'ngb-modal-window #btnNo >> visible=true';
const SEARCH = 'input#SearchBox >> visible=true';
const CONFIRM = 'Are you sure you want to delete the selected Record?';

type Toast = { text: string; kind: string };

/** The app's toasts from now on (text + kind: success = green, warning, error); call the result to read them. */
function watchKinds(app: App): () => Promise<Toast[]> {
  const page = app.page;
  const armed = page.evaluate(() => {
    const w = window as unknown as { __m2T?: { text: string; kind: string }[]; __m2O?: MutationObserver };
    document.querySelectorAll('.notifier__notification').forEach((e) => e.setAttribute('data-m2old', '1'));
    w.__m2T = [];
    w.__m2O?.disconnect();
    const grab = () => document.querySelectorAll('.notifier__notification:not([data-m2old])').forEach((e) => {
      const text = ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      const kind = (/notifier__notification--(\w+)/.exec(String((e as HTMLElement).className)) || [])[1] || '';
      if (text && !w.__m2T!.some((x) => x.text === text)) w.__m2T!.push({ text, kind });
    });
    w.__m2O = new MutationObserver(grab);
    w.__m2O.observe(document.body, { childList: true, subtree: true, characterData: true });
  }).catch(() => undefined);
  return async () => {
    await armed;
    return ((await page.evaluate(() => (window as unknown as { __m2T?: { text: string; kind: string }[] }).__m2T || []).catch(() => [])) as Toast[]);
  };
}

/** Wait (at most `ms`) until a toast matches `re`; returns every toast seen. */
async function toastLike(app: App, read: () => Promise<Toast[]>, re: RegExp, ms = 12000): Promise<Toast[]> {
  for (let t = 0; t < ms; t += 250) {
    if ((await read()).some((x) => re.test(x.text))) break;
    await app.page.waitForTimeout(250);
  }
  return read();
}

const said = (ts: Toast[]) => ts.map((x) => `${x.kind || '?'}: ${x.text}`).join(' | ') || '(no toast)';

/** The sheet's toast: its words (`re`) and its colour (`kind`: success = green, warning, error). */
function expectToast(ts: Toast[], re: RegExp, kind: string, what: string): void {
  const t = ts.find((x) => re.test(x.text));
  expect(t, `${what} (toasts seen: ${said(ts)})`).toBeTruthy();
  expect(t!.kind, `${what}: a ${kind} toast`).toBe(kind);
}

/** Value of a box as stored (a select: its shown option); `raw` keeps the spaces. */
async function val(app: App, sel: string, raw = false): Promise<string> {
  const v = await app.page.locator(sel).first().evaluate((e) => (e.tagName === 'SELECT'
    ? ((e as HTMLSelectElement).selectedOptions[0]?.text || '')
    : String((e as HTMLInputElement).value ?? ''))).catch(() => '');
  return raw ? String(v) : String(v).replace(/\s+/g, ' ').trim();
}

/** A 10-digit mobile number no other run uses. */
const mobileNo = () => `9${String(Date.now()).slice(-9)}`;

/** A typeahead box (Under Group, Account Group): type `typed`, take `label` from its list (DATA_ACC_contra_ledgers). */
async function typeahead(app: App, sel: string, typed: string, label: string): Promise<void> {
  await app.click(sel, { note: `${sel}: open` });
  await app.press('Control+a', { target: sel });
  await app.fill(sel, typed, { note: `${sel}: type ${typed}` });
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a][normalize-space()="${label}"]`, { note: `pick ${label}` });
  await app.sleep(1.5);
  await app.assertValue(sel, label, { note: `${sel} = ${label}` });
}

type GRow = { idx: number; texts: string[] };

/** Rows drawn in the list's grid (not in a popup): row-index and every text in the row. */
async function gridRows(app: App): Promise<GRow[]> {
  const raw = (await app.page.evaluate(() => {
    const by: Record<string, string[]> = {};
    document.querySelectorAll('[role="row"][row-index]').forEach((r) => {
      if (r.closest('.ag-header') || r.closest('ngb-modal-window') || !(r as HTMLElement).getClientRects().length) return;
      const k = r.getAttribute('row-index') || '';
      const list = by[k] || (by[k] = []);
      r.querySelectorAll('*').forEach((e) => {
        const own = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent || '').join(' ').replace(/\s+/g, ' ').trim();
        if (own && !list.includes(own)) list.push(own);
      });
    });
    return by;
  }).catch(() => ({}))) as Record<string, string[]>;
  return Object.entries(raw).map(([k, texts]) => ({ idx: Number(k), texts }))
    .filter((r) => !Number.isNaN(r.idx)).sort((a, b) => a.idx - b.idx);
}

/** Every row of the list (the grid is scrolled top to bottom to draw them all). */
async function allRows(app: App): Promise<GRow[]> {
  const seen = new Map<number, string[]>();
  const add = async () => { for (const r of await gridRows(app)) if (!seen.has(r.idx)) seen.set(r.idx, r.texts); };
  await add();
  const h = await app.page.evaluate(() => (document.querySelector('.ag-body-viewport') as HTMLElement | null)?.scrollHeight || 0).catch(() => 0);
  for (let y = 300; y <= h + 300; y += 300) {
    await app.page.evaluate((top) => { const v = document.querySelector('.ag-body-viewport') as HTMLElement | null; if (v) v.scrollTop = top; }, y).catch(() => undefined);
    await app.page.waitForTimeout(200);
    await add();
  }
  await app.page.evaluate(() => { const v = document.querySelector('.ag-body-viewport') as HTMLElement | null; if (v) v.scrollTop = 0; }).catch(() => undefined);
  return [...seen.entries()].sort((a, b) => a[0] - b[0]).map(([idx, texts]) => ({ idx, texts }));
}

/** Rows that show exactly `name` (as a whole text, not inside a longer name). */
const named = (rows: GRow[], name: string) => rows.filter((r) => r.texts.includes(name));

const BTN_EDIT = '[starts-with(@id,"Grideditbtn") or contains(@title,"Edit") or .//*[local-name()="title"][contains(.,"Edit")]]';
const BTN_DEL = '[starts-with(@id,"Griddelete") or contains(@title,"Delete") or .//*[local-name()="title"][contains(.,"Delete")]]';
/** The Edit/F3 or Delete button of the list row with row-index `idx`. */
const rowBtn = (idx: number, which: string) =>
  `xpath=(//div[@role="row"][@row-index="${idx}"][not(ancestor::ngb-modal-window)]//*[self::button or self::a]${which})[1]`;

// ------------------------------------------------ Account Group
/** Master > Accounts Master > Group: the 'Account Group List' with its group tree. */
async function groupList(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('group', { note: 'Master > Accounts Master > Group' });
  await app.waitText('Account Group List');
  await app.sleep(2);
}

/** F2 on the list: the 'Create Account Group' form. */
async function groupForm(app: App): Promise<void> {
  await app.press('F2', { note: 'F2 (Create/F2)' });
  await app.waitText('Create Account Group');
  await app.sleep(1.5);
}

/** Search box of the list. */
async function search(app: App, text: string): Promise<void> {
  await app.fill(SEARCH, text, { note: `Search ${text}` });
  await app.sleep(2.5);
}

/** row-index of the first list row that shows `name` (-1: none). */
async function rowOf(app: App, name: string): Promise<number> {
  const r = named(await gridRows(app), name)[0];
  return r ? r.idx : -1;
}

/** Save (F10) / Update on the open form; returns the toasts (waits for one matching `re`, at most 12 s). */
async function submit(app: App, re: RegExp, button = '#btn-Save'): Promise<Toast[]> {
  const read = watchKinds(app);
  await app.click(button, { note: button === '#btn-Save' ? 'Save (F10)' : 'Update' });
  return toastLike(app, read, re);
}

/** Leave an open Create / Modify Account Group form without saving; back on the list. */
async function closeGroupForm(app: App): Promise<void> {
  if ((await os.seen(app, 'Create Account Group')) || (await os.seen(app, 'Modify Account Group'))) {
    await app.press('Escape', { note: 'Esc: close the form' });
    await app.sleep(1.5);
    await app.click(YES, { optional: true, insideModal: true, note: 'Close? Yes' });
    await app.sleep(1.5);
  }
  if (!(await os.seen(app, 'Account Group List'))) await groupList(app);
}

/** A NEW group `name` under `under` (picked by typing `typed`), Prohibited left No, saved: the case's precondition. */
async function createGroup(app: App, name: string, under = 'Indirect Expenses', typed = 'Indir'): Promise<void> {
  await groupList(app);
  await groupForm(app);
  await app.fill('#txtGroupName', name, { note: `Group Name ${name}` });
  await typeahead(app, '#drpAccountGroup', typed, under);
  await app.click('#btn-Save', { note: 'Save (F10)' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(1.5);
  await closeGroupForm(app);
}

/** List search + Edit/F3 on the row of `name`: the 'Modify Account Group' form. */
async function openGroup(app: App, name: string): Promise<void> {
  await groupList(app);
  await search(app, name);
  const idx = await rowOf(app, name);
  expect(idx, `${name} is listed in the Account Group List`).toBeGreaterThanOrEqual(0);
  await app.click(rowBtn(idx, BTN_EDIT), { note: `Edit/F3 on ${name}` });
  await app.waitText('Modify Account Group');
  await app.sleep(1.5);
}

/** Delete on the list row of `name`. `answer` Yes: the confirmation is answered Yes; 'No': answered No (never delete). */
async function deleteRow(app: App, name: string, answer: 'Yes' | 'No'): Promise<{ asked: boolean; toasts: Toast[] }> {
  const idx = await rowOf(app, name);
  expect(idx, `${name} is listed`).toBeGreaterThanOrEqual(0);
  const read = watchKinds(app);
  await app.click(rowBtn(idx, BTN_DEL), { note: `Delete on ${name}` });
  let asked = false;
  for (let t = 0; t < 8000; t += 250) {
    asked = await os.seen(app, CONFIRM);
    if (asked || (await read()).length) break;
    await app.page.waitForTimeout(250);
  }
  if (asked) {
    await app.click(answer === 'Yes' ? YES : NO, { insideModal: true, note: `Confirmation: ${answer}` });
    if (answer === 'Yes') await toastLike(app, read, /\S/);
    await app.sleep(1.5);
  }
  return { asked, toasts: await read() };
}

/** Clean-up: delete the group `name` when it is still listed (nothing is asserted). */
async function removeGroup(app: App, name: string): Promise<void> {
  await groupList(app);
  await search(app, name);
  const idx = await rowOf(app, name);
  if (idx < 0) { await app.note(`clean-up: group ${name} is not listed`); return; }
  await app.click(rowBtn(idx, BTN_DEL), { note: `clean-up: Delete group ${name}` });
  await app.waitText(CONFIRM);
  await app.click(YES, { insideModal: true, note: 'Confirmation: Yes' });
  await app.waitText('Record Deleted Successfully');
  await app.sleep(1.5);
}

// ------------------------------------------------ Ledger Master
const LROW = (name: string) => `//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${name}"]]`;

/** Master > Accounts Master > Ledger (Alt+L): the 'Ledger Master' list. */
async function ledgerList(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Master > Accounts Master > Ledger (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(2);
}

/** Station Others in the open party form (DATA_ACC_contra_ledgers, live). */
async function stationOthers(app: App): Promise<void> {
  await app.click('#ddlstation', { note: 'Station' });
  await app.press('O');
  await app.press('t');
  await app.sleep(1.5);
  await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]', { note: 'Station Others' });
  await app.sleep(1);
}

/** Ledger Master > Create/F2: a NEW ledger `name` in `group` (Station Others / mobile when the form asks), F10. */
async function newLedger(app: App, name: string, o: { group?: string; typed?: string; mobile?: string } = {}): Promise<Toast[]> {
  await ledgerList(app);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name, { note: `Ledger name ${name}` });
  if (o.group) await typeahead(app, '#drpAccountGroup', o.typed ?? o.group, o.group);
  if (await app.page.locator('#ddlstation').isVisible().catch(() => false)) await stationOthers(app);
  if (await app.page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', o.mobile ?? mobileNo(), { note: 'Mobile' });
  const read = watchKinds(app);
  await app.press('F10', { note: 'Save the ledger (F10)' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  const out = await read();
  await leaveLedgerForm(app);
  return out;
}

/** Esc out of an open Create / Modify Party form (Close? Yes). */
async function leaveLedgerForm(app: App): Promise<void> {
  await app.press('Escape', { optional: true, note: 'Esc: close the form' });
  await app.sleep(1.5);
  await app.click(YES, { optional: true, insideModal: true, note: 'Close? Yes' });
  await app.sleep(1.5);
}

/** Ledger Master: search `name`, Edit/F3 on its row; the ledger is open (Modify Party). */
async function editLedger(app: App, name: string): Promise<void> {
  await pur.openLedgerList(app, name);
  await app.click(`xpath=${LROW(name)}`, { note: `Ledger ${name}` });
  await app.click(`xpath=${LROW(name)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit/F3 on ${name}` });
  await app.sleep(3);
  await app.assertValue('#txtlegername', name, { note: `${name} is open` });
}

/** Clean-up: delete the ledger `name` when it is listed (nothing is asserted). */
async function removeLedger(app: App, name: string): Promise<void> {
  await pur.openLedgerList(app, name);
  if (!(await app.page.locator(`xpath=${LROW(name)}`).count())) { await app.note(`clean-up: ledger ${name} is not listed`); return; }
  await app.click(`xpath=${LROW(name)}`, { note: `Ledger ${name}` });
  await app.click(`xpath=(${LROW(name)}//*[self::button or self::a]${BTN_DEL})[1]`, { note: `clean-up: Delete ledger ${name}` });
  await app.waitText(CONFIRM);
  await app.click(YES, { insideModal: true, note: 'Confirmation: Yes' });
  await app.waitText('Record Deleted Successfully');
  await app.sleep(1.5);
}
// ---------------------------------------------------------------- end of local helpers

/** Does the visible label that starts with `label` carry a red asterisk (*) (in it or right after it)? */
async function starred(app: App, label: RegExp): Promise<boolean> {
  return app.page.evaluate((src) => {
    const re = new RegExp(src, 'i');
    const own = (e: Element) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent || '').join(' ').trim();
    return [...document.querySelectorAll('label, span, div, p')].some((e) => {
      if (!(e as HTMLElement).getClientRects().length || !re.test(own(e))) return false;
      const around = `${(e as HTMLElement).innerText || ''} ${(e.parentElement as HTMLElement | null)?.innerText?.slice(0, 40) || ''}`;
      return around.includes('*');
    });
  }, label.source).catch(() => false);
}

test('Create a customer ledger with only mandatory fields (name, account group Sundry Debtors, station if enabled) and Save',
  { tag: ['@TC_MSTR_069', '@p2', '@masters', '@ledger'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_069', createsData: true });
  const led = os.freshName('QA_Cust_069');
  const mob = mobileNo();
  let ts: Toast[] = [];

  try {
    await test.step('1. Log in and open the company', async () => {
      await app.useCompany(os.COMPANY);
      await app.ensureSetting('Station Required? = Yes');                 // precondition (QA baseline); put back by the fixture
      await app.ensureSetting('Ledger Name Duplicate allowed? = No');     // precondition (QA baseline); put back by the fixture
    });

    await test.step('2. Open Master > Accounts Master > Ledger', async () => {
      await ledgerList(app);
    });

    await test.step('3. The "Ledger Master" list opens; press F2 (or click "Create/F2")', async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Party');
      await app.sleep(2);
    });

    await test.step('4. Check that the heading reads "Create Party" and note which fields carry a red asterisk (*)', async () => {
      expect(await os.seen(app, 'Create Party'), 'heading "Create Party"').toBe(true);
      for (const [what, re] of [['Party Name', /^Party Name/], ['Account Group', /^Account Group/], ['Station', /^Station/], ['Mobile', /^Mobile/]] as const) {
        expect(await starred(app, re), `mandatory field ${what} is marked *`).toBe(true);
      }
    });

    await test.step('5. Party Name (#txtlegername): type QA-<run>-Cust', async () => {
      await app.fill('#txtlegername', led, { note: `Party Name ${led}` });
    });

    await test.step('6. Account Group: leave the default "Sundry Debtors" (or pick it from the list)', async () => {
      expect(await val(app, '#drpAccountGroup'), 'Account Group default Sundry Debtors').toBe('Sundry Debtors');
    });

    await test.step('7. Station: type Others and pick it from the suggestion list', async () => {
      await stationOthers(app);
      expect(await val(app, '#ddlstation'), 'Station Others').toBe('Others');
    });

    await test.step('8. Mobile: type a 10-digit number, e.g. 9876500001 (mobile is mandatory on the QA company)', async () => {
      await app.fill('#txtMobile', mob, { note: `Mobile ${mob}` });
    });

    await test.step('9. Press F10 (or click Save)', async () => {
      const read = watchKinds(app);
      await app.press('F10', { note: 'Save (F10)' });
      ts = await toastLike(app, read, /Saved Successfully|Invalid|Exists/i);
      expectToast(ts, /Record Saved Successfully/i, 'success', 'Success toast "Record Saved Successfully."');
      expect(await os.seen(app, 'Create Party'), 'the form stays on "Create Party"').toBe(true);
      expect(await val(app, '#txtlegername'), 'the form is empty again (Party Name)').toBe('');
    });

    await test.step('10. Press Esc to close the form; in Ledger Master type the name in "Search"', async () => {
      await leaveLedgerForm(app);
      await search(app, led);
      expect(await app.page.locator(`xpath=${LROW(led)}`).count(), `${led} is listed in Ledger Master`).toBe(1);
      const station = (await app.page.locator(`xpath=${LROW(led)}//div[@col-id="cus_Station"]`).first().innerText().catch(() => '')).trim();
      expect(station, 'listed with Station "Others"').toBe('Others');
    });

    await test.step('11. Open Sale > Bill, click Party Name and search the same name', async () => {
      await os.newSaleBill(app);   // the Select Party list opens on the new bill
      await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', led, { insideModal: true, note: `Search ${led}` });
      await app.sleep(2.5);
      expect(await app.page.locator(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${led}"]`).count(),
        'the ledger is offered in the Sale Bill party picker').toBeGreaterThan(0);
      await os.home(app);   // the bill is left unsaved
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await removeLedger(app, led);
      await os.home(app);
    });
  }
});
