// TC_COTH_019: Edit a staff from the staff page and the change shows on the page and in the list   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: staff QA_Staff_COTH_019_<time> (the sheet's QA-Staff-<run>) with Designation
// 'Salesman', Monthly, Salary 15000 and a fresh test mobile; deleted at the end.
// Data notes: company QA GST Billing General (the sheet's 'QA Billing General'). Precondition 'salary mode = Flat' is set
// on Settings when it is Structured, and put back at the end. QUESTION: the window title 'Edit staff' is UNVERIFIED in the
// sheet: it is matched without regard to capitals.
// Destructive: adds, edits and deletes one staff.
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
// ---- end of payroll steps

test("Edit a staff from the staff page → view details → Edit → 'Edit staff' with the saved values → Designation 'Senior Salesman', Salary 16000 → F10 → staff page shows Senior Salesman and 16000; list row shows salary 16000",
  { tag: ['@TC_COTH_019', '@p2', '@masters', '@payroll'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_019', createsData: true });
  const name = os.freshName('QA_Staff_COTH_019');
  let mobile = '';
  let wasStructured = false;
  const value = async (ctl: string) => (await app.page.locator(staffField(ctl)).first().inputValue().catch(() => '')).trim();

  try {
    await test.step('1. Log in and open the company QA Billing General', async () => {
      await app.useCompany(os.COMPANY);
      wasStructured = await ensureFlat(app);
      mobile = await addStaff(app, name, 15000, { designation: 'Salesman' });   // precondition: the staff exists
    });

    await test.step('2. From the left menu open Staff Register > Attendance & Payroll (page /payroll/attendance)', async () => {
      await attendancePage(app);
    });

    await test.step("3. Click 'view details' on QA-Staff-<run>", async () => {
      await staffPage(app, name);
    });

    await test.step('4. Click Edit', async () => {
      await app.click(button('Edit'), { note: 'Edit' });
      await app.sleep(2);
    });

    await test.step('5. Check the window title and the filled values', async () => {
      expect(await windows(app), "a window titled 'Edit staff' opens").toMatch(/Edit staff/i);
      expect(await value('name'), 'Name is filled with the saved value').toBe(name);
      expect(await value('mobileNo'), 'Mobile No. is filled with the saved value').toBe(mobile);
      expect(await value('designation'), 'Designation is filled with the saved value').toBe('Salesman');
      expect(os.num(await value('salary')), 'Salary is filled with the saved value').toBe(15000);
    });

    await test.step("6. Change Designation to 'Senior Salesman'", async () => {
      await fillStaff(app, { designation: 'Senior Salesman' });
    });

    await test.step('7. Change Salary to 16000', async () => {
      await fillStaff(app, { salary: 16000 });
    });

    await test.step('8. Press F10', async () => {
      await app.note(`Edit save: ${(await saveStaffWindow(app)) || '(no toast)'}`);
      expect(await staffWindowOpen(app), 'the window closes after F10').toBe(false);
    });

    await test.step("9. Read the staff page; then click '<- Attendance & Payroll' and read the row", async () => {
      await app.sleep(2);
      const page = await bodyText(app);
      expect(page, 'the staff page shows Senior Salesman').toContain('Senior Salesman');
      expect(page.replace(/,/g, ''), 'the staff page shows 16000').toMatch(/(?<![\d.])16000(\.00)?(?![\d])/);
      await app.click('xpath=(//*[self::a or self::button][contains(normalize-space(.),"Attendance & Payroll")][not(starts-with(@id,"menu")) and not(ancestor::nav) and not(ancestor::*[starts-with(@id,"menu") or contains(@class,"sidebar")])])[1]',
        { note: "'<- Attendance & Payroll'" });
      await app.waitText('Attendance');
      await app.sleep(3);
      await searchStaff(app, name);
      expect((await rowText(app, name)).replace(/,/g, ''), 'the list row shows salary 16000').toMatch(/(?<![\d.])16000(\.00)?(?![\d])/);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteStaff(app, name);
      if (wasStructured) await putBackStructured(app);
      await os.home(app);
    });
  }
});
