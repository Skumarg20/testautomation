// TC_COTH_042: Payroll Settings sections and default shift values   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none (read only; the Edit shift window is closed with Cancel / Esc).
// Data notes: company QA GST Billing General (the sheet's 'QA Billing General'). Fields from settings.component.ts:36-321;
// shift defaults from edit-shift.component.ts:36-41 (10:00 / 18:00, grace 15, half-day 4). The sheet's precondition is
// 'settings at their defaults' - TC_COTH_045/046 put the shift back after them. QUESTION: the 'Remind at' options are
// taken from the case text, not seen in code (UNVERIFIED in the sheet).
// Not destructive.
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
// ---- end of payroll steps

const REMIND_AT = control(['Remind at'], 'select');

test("Payroll Settings sections and default shift values → Staff Register > Settings → reminders, weekly off, shift, salary mode, overtime, leave types, holidays → 'Remind at' 9:00 / 10:00 / 11:00 AM → Edit shift defaults 10:00 AM - 6:00 PM, grace 15, half-day 4 → no load error",
  { tag: ['@TC_COTH_042', '@p2', '@masters', '@payroll'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_042', createsData: false });

  await test.step('1. Open Staff Register > Settings', async () => {
    await app.useCompany(os.COMPANY);
    await settingsPage(app);
    expect(await bodyText(app), "no message 'Unable to load payroll settings. Retry before making changes.'").not.toMatch(/Unable to load payroll settings/i);
  });

  await test.step('2. Read the section headings from top to bottom', async () => {
    const page = await bodyText(app);
    const parts: [string, RegExp][] = [
      ['attendance reminders: daily reminder', /daily reminder/i], ['remind at', /remind at/i], ['skip reminder on weekly off', /skip reminder on weekly off/i],
      ['weekly off: day', /weekly off/i], ['count as paid', /count weekly off as paid/i], ['rotational off', /rotational off/i],
      ['shift (Edit shift)', /Edit shift/i], ['salary mode Flat', /\bFlat\b/i], ['salary mode Structured', /\bStructured\b/i],
      ['overtime pay', /overtime pay/i], ['leave types (+ add)', /leave types/i], ['holidays (+ Add holiday)', /Add holiday/i],
    ];
    for (const [what, re] of parts) expect(page, `section / field '${what}' is on the page`).toMatch(re);
  });

  await test.step("3. In the attendance reminder section open the 'Remind at' drop-down and note its options", async () => {
    const opts = (await options(app, REMIND_AT)).map((o) => o.replace(/\s+/g, ' '));
    await app.note(`Remind at options: ${JSON.stringify(opts)}`);
    for (const o of ['9:00 AM', '10:00 AM', '11:00 AM']) {
      expect(opts.some((x) => x.replace(/^0/, '').toUpperCase() === o), `'Remind at' offers ${o}`).toBe(true);
    }
  });

  await test.step("4. In the weekly off section note the fields: off day, 'Count weekly off as paid', 'Rotational off'", async () => {
    const day = control(['Weekly off day', 'Off day', 'Weekly off'], 'select');
    const days = await options(app, day);
    await app.note(`Off day options: ${JSON.stringify(days)}`);
    expect(days.some((d) => /sunday/i.test(d)), 'the off day field offers the week days').toBe(true);
    for (const c of ['Count weekly off as paid', 'Rotational off']) {
      expect(await app.page.locator(control([c], 'input')).count(), `field '${c}' is there`).toBeGreaterThan(0);
    }
  });

  await test.step("5. Click 'Edit shift' and read the default values in the 'Edit shift & half-day rules' dialog", async () => {
    await openEditShift(app);
    expect(await windows(app), "dialog 'Edit shift & half-day rules'").toMatch(/Edit shift & half-day rules/i);
    const v = async (sel: string) => (await app.page.locator(sel).first().inputValue().catch(() => '')).trim();
    const start = await v(SHIFT_START);
    const end = await v(SHIFT_END);
    await app.note(`Shift defaults: start ${start}, end ${end}, grace ${await v(GRACE)}, half-day ${await v(HALF_DAY)}`);
    expect(start, 'shift start 10:00 AM').toMatch(/^(10:00(:00)?|10:00 AM)$/i);
    expect(end, 'shift end 6:00 PM').toMatch(/^(18:00(:00)?|0?6:00 PM)$/i);
    expect(os.num(await v(GRACE)), 'late grace 15 minutes').toBe(15);
    expect(os.num(await v(HALF_DAY)), 'half-day below 4 hours').toBe(4);
  });

  await test.step('6. Press Esc / click Cancel to close the dialog without saving', async () => {
    await app.press('Escape', { note: 'Esc: close without saving' });
    await app.sleep(1);
    expect(await shiftWindowOpen(app), 'the dialog is closed').toBe(false);
    expect(await bodyText(app), "no message 'Unable to load payroll settings. Retry before making changes.'").not.toMatch(/Unable to load payroll settings/i);
    await os.home(app);
  });
});
