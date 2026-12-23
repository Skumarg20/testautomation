// TC_COTH_039: Annual quota boundaries 0, 366, 367 and two decimals   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: leave types 'QA Q0 <time>' (code Q0<time>) with quota 0 and 'QA Q366 <time>'
// (code Q366<time>) with quota 366 - saved; 'QA Q367 <time>' (code Q367<time>) with 367 and then 12.55 - refused. Names
// and codes are fresh per run (the sheet's QA Q0 / Q0 ... would be duplicates on a rerun); codes stay within 10
// characters. The two saved leave types stay in the company (no delete in the sources).
// Data notes: company QA GST Billing General (the sheet's 'QA Billing General'). Rules: annualQuota required 0-366,
// pattern ^\d{1,3}(\.\d)?$ (staff-attendance-leave.md section 10), server message from LeaveType.cs:71-110.
// QUESTION: the sheet gives no message for 12.55: refused = the window stays open with the quota flagged or a message.
// Destructive: adds two leave types (QA company only).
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

/** Staff Register > Settings (Payroll Settings). */
async function settingsPage(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/payroll/settings');
  await app.waitText('Edit shift');
  await app.sleep(3);
}

/** The input / select of the open window right after the caption `label`. */
const field = (label: string, tag = 'input') =>
  `xpath=(${LAST}//*[starts-with(normalize-space(text()),"${label}")]/following::${tag}[1])[1]`;

/** A control of the Settings page (not in a window): the first `tag` of the nearest block that holds the caption
 *  `label` and such a control (the pattern of app.formSetting). Several captions may be given (the first found wins). */
const control = (labels: string[], tag = 'input') => `xpath=(${labels.map((l) =>
  `//*[not(ancestor::ngb-modal-window)][starts-with(normalize-space(text()),"${l}")]/ancestor::*[.//${tag}][1]//${tag}`).join(' | ')})[1]`;

/** Is the control flagged as wrong (Angular ng-invalid, aria-invalid, or the browser's own :invalid)? */
async function isFlagged(app: App, sel: string): Promise<boolean> {
  return app.page.locator(sel).first().evaluate((e) => e.classList.contains('ng-invalid') || e.getAttribute('aria-invalid') === 'true'
    || !(e as HTMLInputElement).checkValidity()).catch(() => false);
}

/** Is the check box / switch on? */
async function isOn(app: App, sel: string): Promise<boolean> {
  return app.page.locator(sel).first().isChecked().catch(() => false);
}

/** Click a check box / switch / radio (a hidden box of a styled switch is clicked by script, which Angular sees the same). */
async function toggle(app: App, sel: string, note: string): Promise<void> {
  const loc = app.page.locator(sel).first();
  if (await loc.isVisible().catch(() => false)) await app.click(sel, { note });
  else if (!app.failed) {
    await loc.evaluate((e) => (e as HTMLElement).click());
    await app.note(`${note} (its box is hidden behind the switch: clicked by script)`);
  }
  await app.sleep(2);
}

/** The text of the option chosen in a select. */
async function chosen(app: App, sel: string): Promise<string> {
  return app.page.locator(sel).first().evaluate((e) => {
    const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim();
  }).catch(() => '');
}

/** The texts of a select's options. */
async function options(app: App, sel: string): Promise<string[]> {
  return app.page.locator(sel).first().evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim())).catch(() => []);
}

/** Type `value` in an input; time / date boxes are set as the browser takes them (hh:mm, yyyy-mm-dd). */
async function setBox(app: App, sel: string, value: string | number, note: string): Promise<void> {
  const loc = app.page.locator(sel).first();
  const type = await loc.getAttribute('type').catch(() => '');
  if (/^(time|date|month)$/i.test(type || '') && !app.failed) {
    await loc.fill(String(value));
    await loc.dispatchEvent('change');
    await app.note(note);
  } else {
    await app.press('Control+a', { target: sel });
    await app.fill(sel, value, { insideModal: true, note });
  }
  await app.sleep(0.5);
}

/** Every input / select of the Settings page outside windows: key (id, control name, name, else position) -> value. */
async function settingsState(app: App): Promise<Record<string, string>> {
  const s = await app.page.evaluate(() => {
    const out: Record<string, string> = {};
    const els = [...document.querySelectorAll('input, select')].filter((e) => !e.closest('ngb-modal-window') && (e as HTMLInputElement).type !== 'hidden'
      && !/search/i.test((e as HTMLInputElement).placeholder || '') && e.id !== 'controlRoomSearchField');
    els.forEach((e, i) => {
      const x = e as HTMLInputElement;
      let key = x.id || x.getAttribute('formcontrolname') || x.name || `${x.tagName}#${i}`;
      if (x.type === 'radio') key += `:${x.value}`;
      out[key] = e.tagName === 'SELECT' ? ((e as HTMLSelectElement).options[(e as HTMLSelectElement).selectedIndex]?.text || '').trim()
        : /^(checkbox|radio)$/.test(x.type) ? (x.checked ? 'on' : 'off') : x.value;
    });
    return out;
  }).catch(() => ({} as Record<string, string>));
  await app.note(`Settings: ${JSON.stringify(s)}`);
  return s;
}

/** The text shown with the Edit shift button (the saved shift times, grace and half-day). */
async function shiftText(app: App): Promise<string> {
  const t = await app.page.evaluate(() => {
    const b = [...document.querySelectorAll('button, a')].find((e) => /Edit shift/i.test((e as HTMLElement).innerText || '') && !e.closest('ngb-modal-window'));
    for (let x = b?.parentElement ?? null, k = 0; x && k < 4; x = x.parentElement, k++) {
      const s = ((x as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      if (/\d{1,2}:\d{2}/.test(s)) return s;
    }
    return '';
  }).catch(() => '');
  await app.note(`Shift shown: ${t || '(not found)'}`);
  return t;
}

/** Settings > 'Edit shift': the 'Edit shift & half-day rules' window is open. */
async function openEditShift(app: App): Promise<void> {
  await app.click(button('Edit shift'), { note: 'Edit shift' });
  await app.waitText('Save shift');
  await app.sleep(1.5);
}
const SHIFT_START = field('Shift start');
const SHIFT_END = field('Shift end');
const GRACE = `xpath=(${LAST}//*[@formcontrolname="lateGraceMinutes"] | ${LAST}//*[starts-with(normalize-space(text()),"Late grace")]/following::input[1])[1]`;
const HALF_DAY = `xpath=(${LAST}//*[@formcontrolname="halfDayBelowHours"] | ${LAST}//*[starts-with(normalize-space(text()),"Half-day below")]/following::input[1])[1]`;
/** Is the Edit shift window still open? */
const shiftWindowOpen = async (app: App) => /Save shift/.test(await windows(app));

/** 'Save shift'; waits (at most 6 s) for the window to close. Returns the toasts it caused. */
async function saveShift(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.click(button('Save shift', true), { insideModal: true, note: 'Save shift' });
  for (let t = 0; t < 12 && !app.failed && (await shiftWindowOpen(app)); t++) await app.sleep(0.5);
  return toasts();
}

/** Salary mode radios of Settings (flatSalary / structuredSalary). */
const FLAT = control(['Flat salary', 'Flat'], 'input');
const STRUCTURED = control(['Structured salary', 'Structured'], 'input');

/** Precondition 'Staff Register > Settings > salary mode = Flat'. Returns true when it was Structured (put back at the end). */
async function ensureFlat(app: App): Promise<boolean> {
  await settingsPage(app);
  if (await isOn(app, FLAT)) {
    await app.note('Salary mode is already Flat');
    return false;
  }
  await toggle(app, FLAT, 'Salary mode: Flat (precondition)');
  expect(await isOn(app, FLAT), 'salary mode is Flat').toBe(true);
  return true;
}

/** Put the salary mode back to Structured (when ensureFlat changed it). */
async function putBackStructured(app: App): Promise<void> {
  await settingsPage(app);
  await toggle(app, STRUCTURED, 'Salary mode back to Structured');
}

/** The '+ Add' button of the leave types section of Settings. */
const ADD_LEAVE = 'xpath=(//*[not(ancestor::ngb-modal-window)][contains(translate(normalize-space(text()),"LEAVETYPS","leavetyps"),"leave types")]/following::button[contains(normalize-space(.),"Add")])[1]';
/** Controls of the leave type window (AddLeaveTypeComponent: leaveName, shortCode, salary treatment, annualQuota). */
const LEAVE_NAME = `xpath=(${LAST}//*[@formcontrolname="leaveName"] | ${LAST}//*[starts-with(normalize-space(text()),"Leave name")]/following::input[1])[1]`;
const SHORT_CODE = `xpath=(${LAST}//*[@formcontrolname="shortCode"] | ${LAST}//*[starts-with(normalize-space(text()),"Short code")]/following::input[1])[1]`;
const TREATMENT = field('Salary treatment', 'select');
const QUOTA = `xpath=(${LAST}//*[@formcontrolname="annualQuota"] | ${LAST}//*[starts-with(normalize-space(text()),"Annual quota")]/following::input[1])[1]`;

/** Settings > leave types '+ Add': the leave type window is open. */
async function openAddLeave(app: App): Promise<void> {
  await app.click(ADD_LEAVE, { note: "Leave types '+ Add'" });
  await app.waitText('Annual quota');
  await app.sleep(1.5);
}

/** Type the given values in the open leave type window; `paid` picks 'Paid - salary not deducted', else the LOP option. */
async function fillLeave(app: App, v: { name?: string; code?: string; paid?: boolean; quota?: number | string }): Promise<void> {
  if (v.name !== undefined) await setBox(app, LEAVE_NAME, v.name, `Leave name '${v.name}' (${v.name.length} characters)`);
  if (v.code !== undefined) await setBox(app, SHORT_CODE, v.code, `Short code '${v.code}'`);
  if (v.paid !== undefined) {
    const want = (await options(app, TREATMENT)).find((o) => (v.paid ? /^Paid/i : /^Unpaid/i).test(o)) || (v.paid ? 'Paid - salary not deducted' : 'Unpaid - salary deducted (LOP)');
    await app.select(TREATMENT, want, { insideModal: true, note: `Salary treatment ${want}` });
  }
  if (v.quota !== undefined) await setBox(app, QUOTA, v.quota, `Annual quota ${v.quota}`);
}

/** Is the leave type window still open? */
const leaveWindowOpen = async (app: App) => /Annual quota/.test(await windows(app));

/** Save in the leave type window; waits (at most 6 s) for it to close. Returns the toasts and the window's text. */
async function saveLeave(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.click(button('Save', true), { insideModal: true, note: 'Save' });
  for (let t = 0; t < 12 && !app.failed && (await leaveWindowOpen(app)); t++) await app.sleep(0.5);
  const said = `${await toasts()} ${await windows(app)}`.trim();
  await app.note(`Leave type save: ${said || '(nothing shown)'}`);
  return said;
}

/** Close the leave type window without saving. */
async function closeLeave(app: App): Promise<void> {
  if (await leaveWindowOpen(app)) {
    await app.press('Escape', { note: 'Close the leave type window' });
    await app.sleep(1);
    await app.click(YES, { optional: true, insideModal: true, note: 'Close without saving: Yes (when asked)' });
  }
}

/** The leave types listed on Settings: the text of the entry that shows `name` exactly ('' when not listed). */
async function leaveEntry(app: App, name: string): Promise<string> {
  await settingsPage(app);
  return rowText(app, name);
}
// ---- end of payroll steps

const MSG = /Annual quota must be between 0 and 366 days\.?/i;

test("Annual quota boundaries → quota 0 and 366 saved and listed → 367 refused 'Annual quota must be between 0 and 366 days.' → 12.55 refused (one decimal only)",
  { tag: ['@TC_COTH_039', '@p2', '@masters', '@payroll'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_039', createsData: true });
  const stamp = os.freshName('x').slice(-5);
  const q0 = { name: `QA Q0 ${stamp}`, code: `Q0${stamp}` };
  const q366 = { name: `QA Q366 ${stamp}`, code: `Q366${stamp}` };
  const q367 = { name: `QA Q367 ${stamp}`, code: `Q367${stamp}` };

  try {
    await test.step("1. Open Staff Register > Settings > leave types '+ Add'", async () => {
      await app.useCompany(os.COMPANY);
      await settingsPage(app);
      await openAddLeave(app);
    });

    await test.step('2. Leave name QA Q0, Short code Q0, Paid, Annual quota 0; Save', async () => {
      await fillLeave(app, { ...q0, paid: true, quota: 0 });
      await saveLeave(app);
      expect(await leaveWindowOpen(app), 'quota 0 is saved (the window closes)').toBe(false);
    });

    await test.step("3. '+ Add' again: QA Q366, code Q366, quota 366; Save", async () => {
      await openAddLeave(app);
      await fillLeave(app, { ...q366, paid: true, quota: 366 });
      await saveLeave(app);
      expect(await leaveWindowOpen(app), 'quota 366 is saved (the window closes)').toBe(false);
    });

    await test.step("4. '+ Add' again: QA Q367, code Q367, quota 367; Save and read the message", async () => {
      await openAddLeave(app);
      await fillLeave(app, { ...q367, paid: true, quota: 367 });
      const said = await saveLeave(app);
      const stays = await leaveWindowOpen(app);
      const flagged = await isFlagged(app, QUOTA);
      expect(stays && (MSG.test(said) || flagged), "367 is refused: 'Annual quota must be between 0 and 366 days.' (or the client range check)").toBe(true);
    });

    await test.step('5. Change quota to 12.55; Save and read the message', async () => {
      await fillLeave(app, { quota: '12.55' });
      const said = await saveLeave(app);
      const stays = await leaveWindowOpen(app);
      const flagged = await isFlagged(app, QUOTA);
      await app.note(`12.55: window open ${stays}, quota flagged ${flagged}, said '${said}'`);
      expect(stays && (flagged || MSG.test(said) || /decimal|invalid|quota/i.test(said.replace(/Annual quota/g, ''))), '12.55 is refused (only one decimal allowed)').toBe(true);
    });

    await test.step('Expected: Quota 0 and 366 are saved and listed', async () => {
      await closeLeave(app);
      const e0 = await leaveEntry(app, q0.name);
      expect(e0, `${q0.name} is listed`).not.toBe('');
      expect(e0.replace(q0.name, '').replace(q0.code.toUpperCase(), ''), `${q0.name} has quota 0`).toMatch(/(?<![\d.])0(\.0)?(?![\d.])/);
      const e366 = await rowText(app, q366.name);
      expect(e366, `${q366.name} is listed`).not.toBe('');
      expect(e366.replace(q366.name, '').replace(q366.code.toUpperCase(), ''), `${q366.name} has quota 366`).toMatch(/(?<![\d.])366(\.0)?(?![\d.])/);
      expect(await rowText(app, q367.name), `${q367.name} is not saved`).toBe('');
    });
  } finally {
    await app.cleanup(async () => {
      await closeLeave(app);
      await os.home(app);
    });
  }
});
