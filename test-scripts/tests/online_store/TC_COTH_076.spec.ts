// TC_COTH_076: Working hour end time before start time is refused   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Grocery (the sheet's precondition: a store company with items).
// QUESTION: the store must already exist in QA Grocery; the script never creates a store - it fails at step 1 when there is none.
// Store form opened with 'Edit Store' on the dashboard's store card (the sheet's 'Create / Edit store').
// SAFETY: every store save request (OnlineStore/SaveOnlineStore, MargMart/Save, margmart.com) is stopped by the script
// and recorded, so the real store is never changed; 'refused' = no save request left the page AND a time-range message.
// UNVERIFIED (case ref): no working-hours validation was found in code or docs; the save probably goes out = defect.
// Time boxes: ngx-mat-timepicker inputs; the value is typed, or set as the user's input when the box is read-only.
// Not destructive: nothing is saved (the form is left with Esc).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

// Online Store screens (NOT run live yet): selectors from backend/knowledge/e2e_specs/online-store.md (Angular source),
// backend/knowledge/extra/masters_b.yaml and utilities/TC_COTH_165: /other/onlinestore -> 'Online Store Dashboard'
// (buttons 'Switch to MargMart' / 'Switch to Online Store', 'Copy Store Link', tile 'Manage Item').
const SWITCH_TO_STORE = 'xpath=(//button[normalize-space()="Switch to Online Store"])[1]';
const SWITCH_TO_MART = 'xpath=(//button[normalize-space()="Switch to MargMart"])[1]';
const YES = 'xpath=(//ngb-modal-window//button[normalize-space()="Yes" or @id="btnYes"])[last()]';
const NO = 'xpath=(//ngb-modal-window//button[normalize-space()="No" or @id="btnNo"])[last()]';

/** Left menu 'Online Store' (route /other/onlinestore): the 'Online Store Dashboard' (the store must already exist). */
async function openStore(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/other/onlinestore', { note: "Left menu 'Online Store'" });
  await app.waitText('Online Store Dashboard', { note: "heading 'Online Store Dashboard' (not the 'CREATING ONLINE STORE' banner)" });
  await app.sleep(3);
}

/** 'Switch to Online Store' when it is shown; then the dashboard is in own Online Store mode ('Switch to MargMart'). */
async function ownStoreMode(app: App): Promise<void> {
  await app.click(SWITCH_TO_STORE, { optional: true, note: "'Switch to Online Store' (only when shown)" });
  await app.sleep(3);
  await app.assertVisible(SWITCH_TO_MART, { note: "own Online Store mode: 'Switch to MargMart' is shown" });
}

/** Text of the open windows and the toasts read so far. */
async function shownText(app: App, toasts: () => Promise<string>): Promise<string> {
  const wins = await app.page.evaluate(() => [...document.querySelectorAll('ngb-modal-window, .modal.show, .swal2-popup')]
    .filter((e) => (e as HTMLElement).getClientRects().length).map((e) => (e as HTMLElement).innerText || '').join(' | ')).catch(() => '');
  return `${await toasts()} | ${wins}`.replace(/\s+/g, ' ').trim();
}

/** Wait (at most `ms`) until a toast matching `re` was read; returns all toast text read. */
async function waitToast(app: App, toasts: () => Promise<string>, re: RegExp, ms = 10000): Promise<string> {
  for (let t = 0; t < ms; t += 500) {
    const s = await toasts();
    if (re.test(s)) return s;
    await app.page.waitForTimeout(500);
  }
  return toasts();
}

// Store setup form (OnlineStoreComponent, app-onlinestore.component.ts:186-816, heading 'Store Details'), opened by
// 'Edit Store' on the dashboard's store card. Form controls (code KB): storeName, storeAddress1..3, GSTIN, State,
// workingType ('1' Whole Day / '2' day shifts), dayShiftMor.., MorningStartTime / MorningEndTime, AfternoonStartTime ..,
// WholeDayStartTime / WholeDayEndtTime, Monday..Sunday; image input (change) onFileSelected. NOT seen live.
const EDIT_STORE = 'xpath=(//*[self::button or self::a or self::span or self::i][normalize-space()="Edit Store" or @title="Edit Store" or @ngbtooltip="Edit Store"])[1]';
const ctl = (name: string) => `[formcontrolname="${name}"]`;
const labelled = (label: string) => `xpath=(//*[starts-with(normalize-space(text()),"${label}")]/following::input[not(@type="hidden")][1])[1]`;

/** Every request that would save the store (own store or Marg Mart) is stopped and recorded: the store is never changed. */
async function blockStoreSave(app: App): Promise<() => string[]> {
  const sent: string[] = [];
  await app.page.route((u) => /onlinestore\/saveonlinestore|margmart\/save(\?|$)|margmart\.com/i.test(u.href), async (r) => {
    sent.push(`${r.request().method()} ${r.request().url().split('?')[0]}`);
    await r.abort();
  });
  return () => sent;
}

/** Dashboard store card > 'Edit Store': the store form with the saved values. */
async function editStore(app: App): Promise<void> {
  await app.click(EDIT_STORE, { note: "store card: 'Edit Store'" });
  await app.waitText('Store Details');
  await app.sleep(3);
}

/** Value of an input / select of the open form ('' when not found). */
async function valueOf(app: App, sel: string): Promise<string> {
  return app.page.locator(sel).first().inputValue({ timeout: 3000 }).then((v) => v.trim(), () => '');
}

const DAY_SHIFTS = 'xpath=(//input[@type="radio"][@formcontrolname="workingType"][@value="2"] | //*[contains(translate(normalize-space(.),"DAYSHIFT","dayshift"),"day shift")]/preceding-sibling::input[@type="radio"][1])[1]';
const MORNING = 'xpath=(//input[@type="checkbox"][starts-with(@formcontrolname,"dayShiftMor")])[1]';

/** Type a time into a time box; a read-only picker box gets the value as an input event. Returns what the box shows. */
async function setTime(app: App, control: string, hhmm: string): Promise<string> {
  if (app.failed) return '';
  const box = app.page.locator(ctl(control)).first();
  await box.waitFor({ state: 'visible', timeout: 15000 });
  const typed = await box.fill(hhmm, { timeout: 4000 }).then(() => true, () => false);
  if (!typed) {
    await box.evaluate((e, v) => {
      const i = e as HTMLInputElement;
      i.value = v;
      for (const t of ['input', 'change', 'blur']) i.dispatchEvent(new Event(t, { bubbles: true }));
    }, hhmm);
  }
  await app.page.keyboard.press('Escape').catch(() => undefined);   // close a picker that opened
  const shown = await box.inputValue().catch(() => '');
  await app.note(`${control} = '${shown}' (${typed ? 'typed' : 'set on the read-only picker box'})`);
  return shown;
}

test('Working hour end time before start time is refused',
  { tag: ['@TC_COTH_076', '@p3', '@online_store', '@store-setup'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_076', createsData: false });
  let sent: () => string[] = () => [];
  let toasts: () => Promise<string> = async () => '';

  await test.step('1. Open Online Store > Create / Edit store', async () => {
    await app.useCompany('QA Grocery');
    sent = await blockStoreSave(app);
    await openStore(app);
    await editStore(app);
  });

  await test.step('2. In Working Hour choose day shifts', async () => {
    await app.click(DAY_SHIFTS, { note: 'Working Hour: day shifts' });
    await app.sleep(1);
    if (app.failed) return;
    const morning = app.page.locator(MORNING).first();
    if (!(await morning.isChecked().catch(() => false))) await app.click(MORNING, { note: 'Morning shift' });
    await expect(app.page.locator(ctl('MorningStartTime')).first(), 'the Morning start box is shown').toBeVisible();
  });

  await test.step('3. Morning start 13:00, Morning end 09:00', async () => {
    const start = await setTime(app, 'MorningStartTime', '13:00');
    const end = await setTime(app, 'MorningEndTime', '09:00');
    if (app.failed) return;
    expect(start, 'Morning start holds 13:00 (1:00 PM)').toMatch(/13:00|0?1:00\s*PM/i);
    expect(end, 'Morning end holds 09:00 (9:00 AM)').toMatch(/0?9:00(\s*AM)?/i);
  });

  await test.step('4. Press F10', async () => {
    toasts = os.watchToasts(app);
    await app.press('F10', { note: 'F10 Save' });
    await app.sleep(5);
  });

  await test.step('5. Read the message', async () => {
    if (app.failed) return;
    const said = await shownText(app, toasts);
    await app.note(`message: ${said}; save requests sent: ${sent().join(', ') || 'none'}`);
    await app.screenshot('TC_COTH_076_f10');
    expect(sent(), 'Save is refused: no store save request is sent (defect if the store saves with end before start)').toEqual([]);
    expect(said, 'Save is refused with a time-range message').toMatch(/time|hour/i);
    expect(said, 'the message is about the time range (end before start)').toMatch(/start|end|before|after|greater|less|range|invalid/i);
    expect(said, 'no store saved message').not.toMatch(/Store Created Successfully|saved successfully|updated successfully/i);
  });

  // leave without saving (Esc; a 'close?' question is answered Yes = close without saving)
  await os.home(app);
});
