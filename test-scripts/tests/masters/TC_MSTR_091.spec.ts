// TC_MSTR_091: Each trade account (chemist, pharma, retail, grocery) can create a ledger   (P2)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run).
// Companies (sheet, one run per company, in this order): QA Chemist, QA Pharma Distribution, QA Billing General, QA Grocery.
// Test data the script makes itself: one ledger per company, QA_<trade>_MSTR_091_<time> (the sheet's QA-<run>-<trade>),
// with Sundry Debtors, Station Others, a new 10-digit mobile, and a test value in every other field that shows a red *
// and is empty (text boxes; a GSTIN box gets a correct test GSTIN of the company's state 09).
// Expected (sheet): every trade company saves the ledger with toast "Record Saved Successfully."; the mandatory set per
// trade is recorded (step log: the heading and the starred labels of each company).
// Settings: "Station Required?" = Yes in each (QA baseline) - only read, not changed (a change would be put back in the
// last company only).
// Destructive: creates one ledger per company and deletes it again (sheet step 6).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';

const COMPANIES: [string, string][] = [
  ['QA Chemist', 'Chemist'], ['QA Pharma Distribution', 'Pharma'], ['QA Billing General', 'Retail'], ['QA Grocery', 'Grocery'],
];
const SEARCH = 'input[placeholder="Search here.."]';
const ROW = (n: string) => `//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="${n}"]]`;
const OPTION = (t: string) => `xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="${t}"]`;
const MODAL = 'ngb-modal-window';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const newMobile = () => `9${Date.now().toString().slice(-9)}`;

type Starred = { label: string; id: string; tag: string; type: string; value: string };

test('Each trade account (chemist, pharma, retail, grocery) can create a ledger → in each QA trade company: Create Party with the starred fields → F10 → "Record Saved Successfully." → delete',
  { tag: ['@TC_MSTR_091', '@p2', '@masters', '@ledger', '@trades'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_091', createsData: true });
  const made: [string, string][] = [];     // [company, ledger] saved and not yet deleted
  const mandatory: Record<string, string[]> = {};

  /** Steps 2-6 in the open company. */
  const oneCompany = async (company: string, trade: string): Promise<void> => {
    const name = os.freshName(`QA_${trade}_MSTR_091`);
    await test.step(`2. Open Master > Accounts Master > Ledger and press F2 (${company})`, async () => {
      await app.assertSetting('Station Required? = Yes');
      await ledgerList(app);
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Party');
      await app.sleep(3);
    });

    let stars: Starred[] = [];
    await test.step(`3. Note the heading and every field with a red * (e.g. Station, Mobile, GSTIN, D.L. No.) (${company})`, async () => {
      halt(app);
      const heading = await app.page.locator('xpath=(//*[self::h1 or self::h2 or self::h3 or self::h4 or self::h5][contains(normalize-space(),"Create")])[1]')
        .innerText().catch(() => '');
      stars = await starredFields(app);
      mandatory[company] = stars.map((s) => s.label);
      await app.screenshot(`TC_MSTR_091_${trade}_form`);
      await app.note(`${company}: heading '${heading.trim()}'; starred fields: ${JSON.stringify(stars.map((s) => `${s.label} (#${s.id})`))}`);
    });

    await test.step(`4. Fill Party Name QA-<run>-<trade>, Sundry Debtors and the starred fields (${company})`, async () => {
      await app.fill('#txtlegername', name, { note: `Party Name ${name}` });
      await app.assertValue('#drpAccountGroup', 'Sundry Debtors', { note: 'Account Group Sundry Debtors' });
      await app.fill('#ddlstation', 'Others', { note: 'Station' });
      await app.sleep(2);
      await app.click(OPTION('Others'), { note: 'Station Others' });
      await app.fill('#txtMobile', newMobile(), { note: 'Mobile' });
      // every other starred box that is still empty gets a test value
      halt(app);
      for (const s of await starredFields(app)) {
        if (!s.id || s.value || ['txtlegername', 'drpAccountGroup', 'ddlstation', 'txtMobile'].includes(s.id)) continue;
        if (s.tag === 'select') {
          const opt = await app.page.locator(`#${s.id}`).evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim()).find((t) => t && !/select/i.test(t)) || '');
          if (opt) await app.select(`#${s.id}`, opt, { note: `${s.label}: ${opt}` });
        } else if (/gst/i.test(s.label + s.id)) {
          await app.fill(`#${s.id}`, td.gstin('09', 'AAACQ5555R'), { note: `${s.label}: test GSTIN` });
        } else {
          await app.fill(`#${s.id}`, `QA-${Date.now().toString().slice(-6)}`, { note: `${s.label}: test value` });
        }
      }
    });

    await test.step(`5. Press F10 (${company})`, async () => {
      const said = await f10(app);
      halt(app);
      await app.screenshot(`TC_MSTR_091_${trade}_saved`);
      if (/Saved Successfully/i.test(said)) made.push([company, name]);
      expect(said, `${company} saves the ledger with toast "Record Saved Successfully."`).toMatch(/Record Saved Successfully\./i);
    });

    await test.step(`6. Delete the ledger afterwards (${company})`, async () => {
      await deleteLedger(app, name);
      const at = made.findIndex(([c, n]) => c === company && n === name);
      if (at >= 0 && !app.pendingFailure) made.splice(at, 1);
    });
  };

  try {
    await test.step(`1. Open the first company (${COMPANIES[0][0]})`, async () => {
      await app.useCompany(COMPANIES[0][0]);
    });
    await oneCompany(COMPANIES[0][0], COMPANIES[0][1]);

    await test.step('7. Switch company (Organisation List) and repeat', async () => {
      for (const [company, trade] of COMPANIES.slice(1)) {
        await os.home(app);
        await app.useCompany(company);
        await oneCompany(company, trade);
      }
      await app.note(`Mandatory set per trade: ${JSON.stringify(mandatory)}`);
      // QUESTION: the sheet asks to record the mandatory set per trade (UNVERIFIED labels); no expected set is given, so
      // only the save of every company is asserted.
    });
  } finally {
    await app.cleanup(async () => {
      for (const [company, name] of [...made]) {
        await os.home(app);
        await app.useCompany(company);
        await deleteLedger(app, name);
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

/** The visible form fields whose label carries a '*': label text, the box's id, tag, type and current value. */
async function starredFields(app: App): Promise<Starred[]> {
  return app.page.evaluate(() => {
    const out: { label: string; id: string; tag: string; type: string; value: string }[] = [];
    const labels = [...document.querySelectorAll('label, span, div')].filter((e) => {
      const own = [...e.childNodes].map((c) => c.textContent || '').join('').trim();
      return (e as HTMLElement).offsetParent !== null && /\*/.test((e as HTMLElement).innerText || '') && own.length < 40
        && e.children.length <= 2 && !e.closest('ngb-modal-window');
    });
    for (const l of labels) {
      const text = ((l as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      if (!/^[^*]{1,30}\*$/.test(text)) continue;
      // the box after the label in document order
      const all = [...document.querySelectorAll('input:not([type=hidden]), select, textarea')] as HTMLInputElement[];
      const box = all.find((b) => (l.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) && b.offsetParent !== null);
      if (!box) continue;
      const label = text.replace(/\*$/, '').trim();
      if (out.some((o) => o.label === label)) continue;
      out.push({ label, id: box.id || '', tag: box.tagName.toLowerCase(), type: box.type || '', value: (box.value || '').trim() });
    }
    return out;
  }).catch(() => [] as Starred[]);
}

/** F10 on the open form; returns the toasts seen (waits up to 8 s for the first one). */
async function f10(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 Save' });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(800);
  return toasts();
}

/** Ledger list -> search -> the row's Delete icon -> Confirmation Yes -> "Record Deleted Successfully". */
async function deleteLedger(app: App, name: string): Promise<void> {
  await ledgerList(app);
  await app.fill(SEARCH, name, { note: `Search ${name}` });
  await app.sleep(3);
  await app.click(`xpath=${ROW(name)}//div[@col-id="LedgerName"]`, { note: `Row ${name}` });
  await app.click(`xpath=${ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.waitText('Are you sure you want to delete the selected Record?');
  await app.click(`${MODAL} #btnYes >> visible=true`, { insideModal: true, note: 'Yes' });
  await app.waitText('Record Deleted Successfully');
  await app.sleep(2);
}
