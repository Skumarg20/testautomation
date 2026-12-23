// TC_COTH_046: Late grace 0-240 minutes and half-day 0.5-24 hours limits   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data: none. The current late grace / half-day values are read in the dialog first and put back at the end
// (step 8, also after a failure). Payroll settings are not Control Room settings: the script restores them itself.
// Data notes: company QA GST Billing General (the sheet's 'QA Billing General'). Limits from edit-shift.component.ts:38-41
// (lateGraceMinutes integer 0-240, halfDayBelowHours 0.5-24). 'Refused' = the field is flagged and the dialog stays open.
// QUESTION: how Settings shows the saved values is not recorded: the text next to 'Edit shift' is looked at for them.
// Destructive: changes the shift's grace / half-day and puts them back.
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

test("Late grace 0-240 minutes and half-day 0.5-24 hours limits → grace 241 refused → 240 → half-day 0.4 and 25 refused → 0.5 accepted, dialog closes → half-day 24 accepted → Settings shows the saved values → restore",
  { tag: ['@TC_COTH_046', '@p3', '@masters', '@payroll'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_046', createsData: true });
  let orig = { grace: '', half: '' };
  const value = async (sel: string) => (await app.page.locator(sel).first().inputValue().catch(() => '')).trim();

  /** 'Save shift' with a wrong value: the field is flagged and the dialog stays open. */
  async function refused(sel: string, what: string): Promise<void> {
    await saveShift(app);
    expect(await shiftWindowOpen(app), `${what} is refused (dialog stays open)`).toBe(true);
    expect(await isFlagged(app, sel), `${what} is refused (field flagged)`).toBe(true);
  }

  try {
    await test.step('1. Open Staff Register > Settings > Edit shift', async () => {
      await app.useCompany(os.COMPANY);
      await settingsPage(app);
      await openEditShift(app);
      orig = { grace: await value(GRACE), half: await value(HALF_DAY) };
      await app.note(`Original: late grace ${orig.grace}, half-day below ${orig.half}`);
      expect(orig.grace, 'the current late grace is read').not.toBe('');
    });

    await test.step("2. Type Late grace (minutes) = 241 and click 'Save shift'", async () => {
      await setBox(app, GRACE, 241, 'Late grace 241');
      await refused(GRACE, 'Grace 241');
    });

    await test.step('3. Change Late grace to 240', async () => {
      await setBox(app, GRACE, 240, 'Late grace 240');
    });

    await test.step("4. Type Half-day below (hours) = 0.4 and click 'Save shift'", async () => {
      await setBox(app, HALF_DAY, '0.4', 'Half-day below 0.4');
      await refused(HALF_DAY, 'Half-day 0.4');
    });

    await test.step("5. Change Half-day below to 25 and click 'Save shift'", async () => {
      await setBox(app, HALF_DAY, 25, 'Half-day below 25');
      await refused(HALF_DAY, 'Half-day 25');
    });

    await test.step("6. Change Half-day below to 0.5 and click 'Save shift'", async () => {
      await setBox(app, HALF_DAY, '0.5', 'Half-day below 0.5');
      await saveShift(app);
      expect(await shiftWindowOpen(app), 'grace 240 with half-day 0.5 is accepted and the dialog closes').toBe(false);
    });

    await test.step("7. Open Edit shift again, set Half-day below = 24 and click 'Save shift'", async () => {
      await openEditShift(app);
      expect(os.num(await value(GRACE)), 'the saved grace 240 is shown').toBe(240);
      expect(os.num(await value(HALF_DAY)), 'the saved half-day 0.5 is shown').toBe(0.5);
      await setBox(app, HALF_DAY, 24, 'Half-day below 24');
      await saveShift(app);
      expect(await shiftWindowOpen(app), 'half-day 24 is accepted too (the dialog closes)').toBe(false);
      await settingsPage(app);
      const shown = await shiftText(app);
      expect(shown, 'Settings shows the saved grace 240').toMatch(/(?<![\d.])240(?![\d.])/);
      expect(shown, 'Settings shows the saved half-day 24').toMatch(/(?<![\d.])24(\.0)?(?![\d.])/);
    });
  } finally {
    await test.step('8. Restore the original grace / half-day values', async () => {
      await app.cleanup(async () => {
        if (!orig.grace) return;
        if (await shiftWindowOpen(app)) await app.press('Escape', { note: 'Close the Edit shift dialog' });
        await settingsPage(app);
        await openEditShift(app);
        await setBox(app, GRACE, orig.grace, `Late grace back to ${orig.grace}`);
        await setBox(app, HALF_DAY, orig.half, `Half-day below back to ${orig.half}`);
        await saveShift(app);
        await settingsPage(app);
        await openEditShift(app);
      });
      if (orig.grace) {
        expect(await value(GRACE), 'the original late grace is back').toBe(orig.grace);
        expect(await value(HALF_DAY), 'the original half-day is back').toBe(orig.half);
        await app.press('Escape', { note: 'Close the Edit shift dialog' });
      }
      await os.home(app);
    });
  }
});
