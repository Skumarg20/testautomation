// TC_COTH_032: Consecutive PL days of one staff appear as one leave request in Approvals & Leave   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: staff QA_Staff_Leave_COTH_032_<time> (the sheet's QA-Staff-Leave; Monthly, Salary
// 10000, fresh test mobile) marked PL on Monday, Tuesday and Wednesday of last week in Attendance & Payroll; the staff is
// deleted at the end (the request is left pending - the sheet does not approve or reject it).
// Data notes: company QA GST Billing General (the sheet's 'QA Billing General'). buildPendingRequests
// (approvals-leave.component.ts:151-190) merges consecutive days per staff + status. QUESTION: the pending list is not
// recorded: a request is an entry of the left list showing the staff name (the leave balance table is left out); the
// dates are looked for on the page with their year (dd-mm-yyyy, '8 Dec 2026', ...).
// Destructive: one staff with three PL days.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

// ---- payroll steps (local: there is no payroll helper in lib/). Routes, captions, buttons and messages from
// backend/knowledge/extra/masters_b.yaml (Payroll screens: Staff Attendance & Payroll /payroll/attendance, Approvals & Leave
// /payroll/approvalsleave, Payroll Settings /payroll/settings, Staff page /payroll/staffedit/:linkid) and the sheet; the
// Add Staff form control names (name, mobileNo, designation, payoutType, salary) from codekb AddStaffComponent.
// No payroll screen is recorded in any spec yet: fields are found by control name or caption, buttons by their text.
const LAST = '(//ngb-modal-window)[last()]';
/** The button whose text contains `text` (in the open window when `inWindow`). */
const button = (text: string, inWindow = false) =>
  `xpath=(${inWindow ? LAST : ''}//button[contains(normalize-space(.),"${text}")])[1]`;
/** A row (table or grid) of the page that shows `name`. */
const staffRow = (name: string) => `xpath=(//*[self::tr or @role="row"][.//*[normalize-space(text())="${name}"]])[1]`;
/** Yes / No of the confirmation window. */
const YES = `xpath=(${LAST}//button[normalize-space()="Yes" or @id="btnYes"])[1]`;
const NO = `xpath=(${LAST}//button[normalize-space()="No" or @id="btnNo"])[1]`;
/** The search box of Attendance & Payroll ('Search employee...', control searchText). */
const SEARCH = 'xpath=(//input[@id="searchText" or @formcontrolname="searchText" or starts-with(@placeholder,"Search employee")])[1]';

/** Text of every open window. */
async function windows(app: App): Promise<string> {
  const ms = app.page.locator('ngb-modal-window:visible, .modal.show, [role=dialog]:visible');
  const n = await ms.count().catch(() => 0);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push((await ms.nth(i).innerText().catch(() => '')) || '');
  return out.join('\n').replace(/\s+/g, ' ');
}

/** Text of the whole page (windows included), spaces folded. */
async function bodyText(app: App): Promise<string> {
  return ((await app.page.innerText('body').catch(() => '')) || '').replace(/\s+/g, ' ');
}

/** Staff Register > Attendance & Payroll. */
async function attendancePage(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/payroll/attendance');
  await app.waitText('Attendance');
  await app.sleep(3);
}

/** Type `text` in the search box of Attendance & Payroll ('' clears it). */
async function searchStaff(app: App, text: string): Promise<void> {
  await app.fill(SEARCH, text, { note: text ? `Search ${text}` : 'Clear the search box' });
  await app.sleep(2);
}

/** Is the staff `name` listed on the page now? */
async function listed(app: App, name: string): Promise<boolean> {
  return (await app.page.locator(staffRow(name)).count().catch(() => 0)) > 0;
}

/** Text of the row / list entry that shows `name` (exactly, else within a longer text; '' when none). */
async function rowText(app: App, name: string): Promise<string> {
  const t = await app.page.evaluate((nm) => {
    const leaves = [...document.querySelectorAll('body *')].filter((e) => (e as HTMLElement).childElementCount === 0
      && (e as HTMLElement).getClientRects().length && !e.closest('ngb-modal-window') && ((e as HTMLElement).innerText || '').includes(nm));
    const leaf = leaves.find((e) => ((e as HTMLElement).innerText || '').trim() === nm) || leaves[0];
    if (!leaf) return '';
    // the table row / list item, else the smallest block that shows more than the name
    let x: Element | null = leaf.closest('tr, li, [role=row]');
    for (let k = 0, y: Element | null = leaf; !x && y && k < 6; k++, y = y.parentElement) {
      if (y !== leaf && ((y as HTMLElement).innerText || '').trim().length > nm.length + 1) x = y;
    }
    return (((x || leaf) as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
  }, name).catch(() => '');
  await app.note(`Row of ${name}: ${t || '(none)'}`);
  return t;
}

/** A control of the open Add / Edit staff window by its form control name (codekb AddStaffComponent). */
const staffField = (ctl: string) => `xpath=(${LAST}//*[@formcontrolname="${ctl}"])[1]`;

let mobileNo = 0;
/** A 10-digit test mobile number no other staff of this run has. */
function freshMobile(): string {
  mobileNo += 1;
  return `9${String(Date.now()).slice(-7)}${String(mobileNo % 100).padStart(2, '0')}`;
}

/** + Add Staff - F2: the 'Add Staff' window is open. */
async function openAddStaff(app: App): Promise<void> {
  await app.press('F2', { note: "+ Add Staff - F2" });
  await app.waitText('Add Staff');
  await app.sleep(1.5);
}

type StaffValues = { name?: string; mobile?: string; designation?: string; payout?: string; salary?: number | string };

/** Type the given values in the open Add / Edit staff window. */
async function fillStaff(app: App, v: StaffValues): Promise<void> {
  if (v.name !== undefined) await app.fill(staffField('name'), v.name, { insideModal: true, note: `Name ${v.name}` });
  if (v.mobile !== undefined) await app.fill(staffField('mobileNo'), v.mobile, { insideModal: true, note: `Mobile No. ${v.mobile}` });
  if (v.designation !== undefined) await app.fill(staffField('designation'), v.designation, { insideModal: true, note: `Designation ${v.designation}` });
  if (v.payout) {
    const tag = await app.page.locator(staffField('payoutType')).first().evaluate((e) => e.tagName).catch(() => '');
    if (tag === 'SELECT') await app.select(staffField('payoutType'), v.payout, { insideModal: true, note: `Payout type ${v.payout}` });
    else await app.click(`xpath=(${LAST}//*[self::label or self::button or self::span][normalize-space(.)="${v.payout}"])[1]`, { insideModal: true, note: `Payout type ${v.payout}` });
  }
  if (v.salary !== undefined) {
    await app.press('Control+a', { target: staffField('salary') });
    await app.fill(staffField('salary'), v.salary, { insideModal: true, note: `Salary ${v.salary}` });
  }
}

/** Is the Add / Edit staff window open? */
const staffWindowOpen = async (app: App) =>
  (await app.page.locator(`xpath=${LAST}//*[@formcontrolname="salary" or @formcontrolname="mobileNo"]`).count().catch(() => 0)) > 0;

/** F10 in the open staff window; waits (at most 10 s) for it to close. Returns the toasts it caused. */
async function saveStaffWindow(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 Save' });
  for (let t = 0; t < 20 && !app.failed && (await staffWindowOpen(app)); t++) await app.sleep(0.5);
  return toasts();
}

/** A new staff (Monthly, `salary`, a fresh mobile unless given) added from Attendance & Payroll; returns its mobile. */
async function addStaff(app: App, name: string, salary: number = 10000, more: StaffValues = {}): Promise<string> {
  await attendancePage(app);
  await openAddStaff(app);
  const mobile = more.mobile ?? freshMobile();
  await fillStaff(app, { name, mobile, payout: 'Monthly', salary, ...more });
  await app.note(`Add staff ${name}: ${(await saveStaffWindow(app)) || '(no toast)'}`);
  await attendancePage(app);
  await searchStaff(app, name);
  await app.assertVisible(staffRow(name), { note: `${name} is in Attendance & Payroll` });
  return mobile;
}

/** Attendance & Payroll > 'view details' on the staff's row: the staff page is open. */
async function staffPage(app: App, name: string): Promise<void> {
  await attendancePage(app);
  await searchStaff(app, name);
  await app.click(`xpath=(${staffRow(name).slice(6)}//*[self::a or self::button or self::span][contains(translate(normalize-space(.),"VIEWDETAILS","viewdetails"),"view details")])[1]`,
    { note: `view details of ${name}` });
  await app.waitText('Generate Payslip');
  await app.sleep(3);
}

/** Clean-up: staff page > Delete > Yes (soft delete, staff-edit.component.ts deleteStaff). */
async function deleteStaff(app: App, name: string): Promise<void> {
  await staffPage(app, name);
  await app.click(button('Delete'), { note: `Delete ${name}` });
  await app.sleep(1.5);
  await app.click(YES, { insideModal: true, note: 'Confirmation: Yes' });
  await app.sleep(3);
}

const pad2 = (n: number) => String(n).padStart(2, '0');
/** yyyy-mm-dd of a local date. */
const isoOf = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
/** yyyy-mm-dd of `from` (default today) + `n` days. */
function dayOf(n = 0, from: Date = new Date()): string {
  return isoOf(new Date(from.getFullYear(), from.getMonth(), from.getDate() + n));
}
const dateOf = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** The day `iso` as the app may write it: dd-mm-yyyy, dd/mm/yyyy, yyyy-mm-dd, '5 Dec 2026', 'Dec 5, 2026'. */
function dateRe(iso: string): RegExp {
  const [y, m, d] = iso.split('-').map(Number);
  const mon = MON[m - 1];
  return new RegExp(`(\\b0?${d}[-/.]0?${m}[-/.]${y}\\b|\\b${y}-${pad2(m)}-${pad2(d)}\\b|\\b0?${d}(st|nd|rd|th)?\\s+${mon}[a-z]*\\.?,?\\s+${y}\\b|\\b${mon}[a-z]*\\.?\\s+0?${d},?\\s+${y}\\b)`, 'i');
}

/** The previous / next arrow of the date (or month) navigator - not recorded: found by title, class or arrow sign. */
const PREV = 'xpath=(//button[not(ancestor::ngb-modal-window)][contains(translate(concat(@title," ",@aria-label," ",@class),"PREVIOUS","previous"),"prev") or normalize-space(.)="‹" or normalize-space(.)="<" or normalize-space(.)="«" or normalize-space(.)="❮" or .//*[contains(@class,"chevron-left") or contains(@class,"arrow-left") or contains(@class,"angle-left")]])[1]';
const NEXT = 'xpath=(//button[not(ancestor::ngb-modal-window)][contains(translate(concat(@title," ",@aria-label," ",@class),"NEXT","next"),"next") or normalize-space(.)="›" or normalize-space(.)=">" or normalize-space(.)="»" or normalize-space(.)="❯" or .//*[contains(@class,"chevron-right") or contains(@class,"arrow-right") or contains(@class,"angle-right")]])[1]';

/** The date the attendance date navigator shows (yyyy-mm-dd), read next to its Today button; '' when none is found. */
async function shownDate(app: App): Promise<string> {
  return app.page.evaluate(() => {
    const MONS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
    const iso = (y: string | number, m: string | number, d: string | number) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const read = (t: string): string => {
      let m = /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(t);
      if (m) return iso(m[1], m[2], m[3]);
      m = /\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\b/.exec(t);
      if (m) return iso(m[3], +m[2], +m[1]);
      m = /\b(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})\b/.exec(t);
      if (m && MONS.includes(m[2].slice(0, 3).toLowerCase())) return iso(m[3], MONS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1, +m[1]);
      m = /\b([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})\b/.exec(t);
      if (m && MONS.includes(m[1].slice(0, 3).toLowerCase())) return iso(m[3], MONS.indexOf(m[1].slice(0, 3).toLowerCase()) + 1, +m[2]);
      return '';
    };
    const today = [...document.querySelectorAll('button, a, span')].find((e) => (e as HTMLElement).getClientRects().length
      && ((e as HTMLElement).innerText || '').trim() === 'Today' && !e.closest('ngb-modal-window'));
    for (let x = today?.parentElement ?? null, k = 0; x && k < 5; x = x.parentElement, k++) {
      const vals = [...x.querySelectorAll('input')].map((i) => (i as HTMLInputElement).value).join(' ');
      const got = read(vals) || read((x as HTMLElement).innerText || '');
      if (got) return got;
    }
    return '';
  }).catch(() => '');
}

/** Move the attendance date navigator to the day `iso` (a date box is filled; else the arrows are clicked day by day). */
async function goToDate(app: App, iso: string): Promise<void> {
  const box = app.page.locator('input[type="date"]:visible').first();
  if ((await box.count().catch(() => 0)) && !app.failed) {
    await box.fill(iso);
    await box.dispatchEvent('change');
    await app.note(`Date box: ${iso}`);
    await app.sleep(2);
  }
  for (let i = 0; i < 120 && !app.failed; i++) {
    const now = await shownDate(app);
    if (!now || now === iso) break;
    await app.click(now > iso ? PREV : NEXT, { note: `${now > iso ? 'Previous' : 'Next'} day (shown ${now}, wanted ${iso})` });
    await app.sleep(1.2);
  }
  expect(await shownDate(app), `the date navigator shows ${iso}`).toBe(iso);
}

/** The attendance codes of MARK ATTENDANCE (P Present, A Absent, HD Half day, PL Paid leave, WO Weekly off, OD Out duty). */
const CODES = ['P', 'A', 'HD', 'PL', 'WO', 'OD'];

/** Click the code `code` in the staff's row (each choice saves at once: POST Attendance/Save). */
async function mark(app: App, name: string, code: string): Promise<void> {
  await app.click(`xpath=(${staffRow(name).slice(6)}//*[self::button or self::label or self::span or self::a][normalize-space(text())="${code}"])[1]`,
    { note: `${code} for ${name}` });
  await app.sleep(2);
}

/**
 * Every staff row of the attendance list with the code shown as chosen ('' = none chosen). The look of a chosen code is
 * not recorded: a code counts as chosen when it (or its parent) has an active / selected / checked class, aria-pressed /
 * aria-checked = true, or its radio box is checked.
 */
async function rowStatuses(app: App): Promise<{ text: string; status: string }[]> {
  const rows = await app.page.evaluate((codes) => {
    const out: { text: string; status: string }[] = [];
    const rs = [...document.querySelectorAll('tbody tr, [role=row]')].filter((r) => (r as HTMLElement).getClientRects().length && !r.closest('ngb-modal-window'));
    for (const r of rs) {
      const opts = [...r.querySelectorAll('button, label, span, a')].filter((e) => codes.includes(((e as HTMLElement).innerText || '').trim()));
      if (!opts.length) continue;
      const on = (e: Element) => {
        let x: Element | null = e;
        for (let k = 0; x && k < 2; k++, x = x.parentElement) {
          if (/\b(active|selected|checked)\b/i.test(String((x as HTMLElement).className)) || x.getAttribute('aria-pressed') === 'true'
            || x.getAttribute('aria-checked') === 'true') return true;
        }
        const id = (e as HTMLLabelElement).htmlFor;
        const box = (id ? document.getElementById(id) : null) || e.querySelector('input') || e.previousElementSibling;
        return !!box && box.tagName === 'INPUT' && (box as HTMLInputElement).checked;
      };
      const chosen = opts.find(on);
      out.push({ text: ((r as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim(), status: chosen ? ((chosen as HTMLElement).innerText || '').trim() : '' });
    }
    return out;
  }, CODES).catch(() => [] as { text: string; status: string }[]);
  await app.note(`Attendance rows: ${JSON.stringify(rows.map((r) => [r.text.slice(0, 40), r.status]))}`);
  return rows;
}

/** The code shown as chosen for the staff `name` ('(no row)' when the staff is not listed). */
async function statusOf(app: App, name: string): Promise<string> {
  const r = (await rowStatuses(app)).find((x) => x.text.includes(name));
  return r ? r.status : '(no row)';
}
// ---- end of payroll steps

test("Consecutive PL days of one staff appear as one leave request → PL on Mon, Tue, Wed of last week → Approvals & Leave → one pending 'Leave Request' for the staff, Mon to Wed, 3 days; not three requests",
  { tag: ['@TC_COTH_032', '@p2', '@masters', '@payroll'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_032', createsData: true });
  const name = os.freshName('QA_Staff_Leave_COTH_032');
  const t = new Date();
  const monday = dayOf(-((t.getDay() + 6) % 7) - 7);   // Monday of last week
  const days = [monday, dayOf(1, dateOf(monday)), dayOf(2, dateOf(monday))];
  let entries: string[] = [];

  /** The pending request entries that show the staff (outside tables): their texts. */
  async function requests(): Promise<string[]> {
    const r = await app.page.evaluate((nm) => {
      const leaves = [...document.querySelectorAll('body *')].filter((e) => (e as HTMLElement).childElementCount === 0
        && (e as HTMLElement).getClientRects().length && ((e as HTMLElement).innerText || '').trim() === nm && !e.closest('table, ngb-modal-window'));
      return leaves.map((l) => {
        let x: Element | null = l;
        for (let k = 0; x && k < 4; k++, x = x.parentElement) {
          if (/(day|leave|request|pending|\d{4})/i.test(((x as HTMLElement).innerText || '').replace(nm, ''))) break;
        }
        return ((x as HTMLElement | null)?.innerText || '').replace(/\s+/g, ' ').trim();
      });
    }, name).catch(() => [] as string[]);
    await app.note(`Pending entries of ${name}: ${JSON.stringify(r)}`);
    return r;
  }

  try {
    await test.step('1. Log in and open QA Billing General', async () => {
      await app.useCompany(os.COMPANY);
      // precondition: the staff marked PL on three consecutive days (Mon, Tue, Wed of last week)
      await addStaff(app, name, 10000);
      for (const d of days) {
        await goToDate(app, d);
        await mark(app, name, 'PL');
        expect(await statusOf(app, name), `${d} is PL`).toBe('PL');
      }
    });

    await test.step('2. Open Staff Register > Approvals & Leave', async () => {
      await os.home(app);
      await app.goto('/payroll/approvalsleave');
      await app.waitText('Approve');
      await app.sleep(4);
    });

    await test.step('3. Read the pending requests list on the left', async () => {
      entries = await requests();
      expect(entries.length, `one pending request for ${name}, not three separate requests`).toBe(1);
      expect(entries[0], "it is a 'Leave Request'").toMatch(/Leave Request/i);
    });

    await test.step('4. Click the request of QA-Staff-Leave and read the dates and days', async () => {
      await app.click(`xpath=(//*[not(ancestor::table)][not(ancestor::ngb-modal-window)][normalize-space(text())="${name}"])[1]`, { note: `Request of ${name}` });
      await app.sleep(2);
      const text = await bodyText(app);
      expect(text, `the request starts on Monday ${days[0]}`).toMatch(dateRe(days[0]));
      expect(text, `the request ends on Wednesday ${days[2]}`).toMatch(dateRe(days[2]));
      const after = (await requests())[0] ?? '';
      expect(`${entries[0]} ${after}`, 'the request covers 3 days').toMatch(/\b3\s*days?\b/i);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteStaff(app, name);
      await os.home(app);
    });
  }
});
