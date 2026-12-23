// TC_COTH_047: Holiday can only be added inside the company's books year   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: holidays 'QA Holiday In <time>' dated 15 August of the current books year and
// 'QA Holiday Out <time>' dated 15 August of the next books year (the sheet's 15-08-2026 / 15-08-2027; the books year is
// taken as April-March around today). 'QA Holiday In' is deleted afterwards when the screen offers a delete (step 7).
// Data notes: company QA GST Billing General (the sheet's 'QA Billing General'). insideBookYear check of
// add-holiday.component.ts:55-101 (holidays limited to FinancialYearFrom/To). QUESTION: the out-of-year message text is not
// quoted anywhere (UNVERIFIED): the refusal is 'the date cannot be picked, or the date field is flagged and not saved'.
// Destructive: adds one holiday (QA company only), deleted again when the screen allows.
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

const HOLIDAY_NAME = field('Holiday name');
const HOLIDAY_DATE = `xpath=(${LAST}//input[@type="date"] | ${LAST}//*[@formcontrolname="holidayDate" or @formcontrolname="date"] | ${LAST}//*[starts-with(normalize-space(text()),"Date")]/following::input[1])[1]`;

test("Holiday can only be added inside the company's books year → '+ Add holiday' 'QA Holiday In' 15-08 of this books year → listed → 'QA Holiday Out' 15-08 of the next books year → cannot be picked / flagged, not saved, not listed",
  { tag: ['@TC_COTH_047', '@p2', '@masters', '@payroll'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_047', createsData: true });
  const stamp = os.freshName('x').slice(-6);
  const inName = `QA Holiday In ${stamp}`;
  const outName = `QA Holiday Out ${stamp}`;
  const t = new Date();
  const fy = t.getMonth() >= 3 ? t.getFullYear() : t.getFullYear() - 1;   // books year 01-04-fy .. 31-03-(fy+1)
  const inDate = `${fy}-08-15`;
  const outDate = `${fy + 1}-08-15`;
  const dmy = (iso: string) => iso.split('-').reverse().join('-');

  /** '+ Add holiday': the holiday window is open. */
  async function openAddHoliday(): Promise<void> {
    await app.click('xpath=(//button[not(ancestor::ngb-modal-window)][contains(translate(normalize-space(.),"ADHOLIY","adholiy"),"add holiday")])[1]', { note: "'+ Add holiday'" });
    await app.waitText('Holiday name');
    await app.sleep(1.5);
  }

  /** The date box of the holiday window: a date input gets yyyy-mm-dd, a text box dd-mm-yyyy. Returns what it holds after. */
  async function setDate(iso: string): Promise<string> {
    const type = (await app.page.locator(HOLIDAY_DATE).first().getAttribute('type').catch(() => '')) || '';
    await setBox(app, HOLIDAY_DATE, /date/i.test(type) ? iso : dmy(iso), `Date ${dmy(iso)}`);
    return (await app.page.locator(HOLIDAY_DATE).first().inputValue().catch(() => '')).trim();
  }

  /** Save in the holiday window; waits (at most 6 s) for it to close. Returns the toasts and the window text. */
  async function saveHoliday(): Promise<string> {
    const toasts = os.watchToasts(app);
    await app.click(button('Save', true), { insideModal: true, note: 'Save' });
    for (let i = 0; i < 12 && !app.failed && /Holiday name/.test(await windows(app)); i++) await app.sleep(0.5);
    return `${await toasts()} ${await windows(app)}`.trim();
  }

  try {
    await test.step('1. Open Staff Register > Settings', async () => {
      await app.useCompany(os.COMPANY);
      await settingsPage(app);
    });

    await test.step("2. In the holidays section click '+ Add holiday'", async () => {
      await openAddHoliday();
    });

    await test.step("3. Holiday name = 'QA Holiday In', date inside the books year (e.g. 15-08-2026), save", async () => {
      await setBox(app, HOLIDAY_NAME, inName, `Holiday name ${inName}`);
      await setDate(inDate);
      await app.note(`Save of ${inName}: ${await saveHoliday()}`);
      expect(/Holiday name/.test(await windows(app)), `${inName} is saved (the window closes)`).toBe(false);
      await settingsPage(app);
      const entry = await rowText(app, inName);
      expect(entry, `'${inName}' is listed`).not.toBe('');
      expect(entry, `'${inName}' is listed with its date ${dmy(inDate)}`).toMatch(dateRe15Aug(fy));
    });

    await test.step("4. Click '+ Add holiday' again, name = 'QA Holiday Out'", async () => {
      await openAddHoliday();
      await setBox(app, HOLIDAY_NAME, outName, `Holiday name ${outName}`);
    });

    await test.step('5. Pick or type a date in the next books year (e.g. 15-08-2027) and click save', async () => {
      const held = await setDate(outDate);
      const max = (await app.page.locator(HOLIDAY_DATE).first().getAttribute('max').catch(() => '')) || '';
      await app.note(`Date box holds '${held}' (max '${max}')`);
      const said = await saveHoliday();
      await app.note(`Save of ${outName}: ${said}`);
    });

    await test.step('6. Read the date field and any message', async () => {
      const open = /Holiday name/.test(await windows(app));
      const held = open ? (await app.page.locator(HOLIDAY_DATE).first().inputValue().catch(() => '')).trim() : '';
      const flagged = open && (await isFlagged(app, HOLIDAY_DATE));
      const picked = held === outDate || held === dmy(outDate);
      await app.note(`Out-of-year date: window open ${open}, held '${held}', flagged ${flagged}`);
      expect(open, 'the next-year holiday is not saved (the window stays open)').toBe(true);
      expect(!picked || flagged, 'the next-year date cannot be picked, or the date field is flagged (outsideBookYear)').toBe(true);
      await app.press('Escape', { note: 'Close the holiday window' });
      await app.click(YES, { optional: true, insideModal: true, note: 'Close without saving: Yes (when asked)' });
      await settingsPage(app);
      expect(await rowText(app, outName), `'${outName}' is not in the holiday list`).toBe('');
    });
  } finally {
    await test.step("7. Delete 'QA Holiday In' afterwards if the screen allows", async () => {
      await app.cleanup(async () => {
        if (await windows(app)) await app.press('Escape', { note: 'Close the open window' });
        await settingsPage(app);
        const del = `xpath=(//*[self::tr or self::li or @role="row" or contains(@class,"item")][.//*[contains(normalize-space(text()),"${inName}")]]//*[self::button or self::a or self::i][contains(translate(concat(@title," ",@class," ",normalize-space(.)),"DELETRASH","deletrash"),"delete") or contains(translate(concat(@title," ",@class),"TRASH","trash"),"trash")])[1]`;
        // 'if the screen allows': the holiday list may have no delete
        await app.click(del, { optional: true, note: `Delete ${inName} (when the screen offers it)` });
        await app.click(YES, { optional: true, insideModal: true, note: 'Confirmation: Yes' });
        await app.sleep(2);
        await os.home(app);
      });
    });
  }
});

/** 15 August of the year `y` as the list may write it (15-08-yyyy, 15/08/yyyy, yyyy-08-15, 15 Aug yyyy, Aug 15, yyyy). */
function dateRe15Aug(y: number): RegExp {
  return new RegExp(`(15[-/.]0?8[-/.]${y}|${y}-08-15|15(th)?\\s+Aug[a-z]*\\.?,?\\s+${y}|Aug[a-z]*\\.?\\s+15,?\\s+${y})`, 'i');
}
