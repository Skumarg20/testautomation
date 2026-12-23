// TC_COTH_078: Change store image accepts a jpg and refuses a non-image file   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Grocery (the sheet's precondition: a store company with items).
// QUESTION: the store must already exist in QA Grocery; the script never creates a store - it fails at step 1 when there is none.
// Files are made inside the script: a 64 x 64 JPEG (692 bytes, under 1 MB) and a small .txt.
// 'Change Image' = the store form's file input ((change) onFileSelected); the preview = the picture next to it.
// UNVERIFIED (case ref): accepted file types / size for the store image are not documented. A file input with accept=
// image/* is still given the .txt (as a user picking 'All files'), then the message and the preview are read.
// SAFETY: every store save request (OnlineStore/SaveOnlineStore, MargMart/Save, margmart.com) is stopped and recorded;
// step 6 leaves with Esc, so the store's real image is never changed (checked: no save request was sent).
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

const FILE = 'xpath=(//*[contains(normalize-space(.),"Change Image")]/ancestor-or-self::*[.//input[@type="file"]][1]//input[@type="file"] | //input[@type="file"])[1]';
const PREVIEW = 'xpath=(//*[contains(normalize-space(text()),"Change Image")]/ancestor::*[.//img][1]//img)[1]';
const JPG = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCABAAEADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDGooorgPrgooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigD/9k=', 'base64');
const TXT = Buffer.from('QA test file - not an image\n', 'utf-8');

async function preview(app: App): Promise<string> {
  return app.page.locator(PREVIEW).first().getAttribute('src', { timeout: 3000 }).then((s) => s ?? '', () => '');
}

test('Change store image accepts a jpg and refuses a non-image file',
  { tag: ['@TC_COTH_078', '@p3', '@online_store', '@store-setup'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_078', createsData: false });
  let sent: () => string[] = () => [];
  let old = '';
  let jpg = '';
  let toasts: () => Promise<string> = async () => '';
  let accept = '';

  await test.step('1. Open Online Store > Edit store', async () => {
    await app.useCompany('QA Grocery');
    sent = await blockStoreSave(app);
    await openStore(app);
    await editStore(app);
    await app.assertText('Change Image', { note: "'Change Image' is on the store form" });
    old = await preview(app);
    await app.note(`store image before: ${old.slice(0, 80) || '(none)'}`);
  });

  await test.step("2. Click 'Change Image' and pick the .jpg", async () => {
    if (app.failed) return;
    await app.page.locator(FILE).first().setInputFiles({ name: 'qa_store.jpg', mimeType: 'image/jpeg', buffer: JPG });
    await app.note('picked qa_store.jpg (692 bytes)');
    await app.sleep(3);
  });

  await test.step('3. Look at the store image preview', async () => {
    if (app.failed) return;
    jpg = await preview(app);
    await app.note(`preview after the jpg: ${jpg.slice(0, 80) || '(none)'}`);
    await app.screenshot('TC_COTH_078_jpg');
    expect(jpg, 'a preview picture is shown').not.toBe('');
    expect(jpg, 'the jpg replaces the old image in the preview').not.toBe(old);
  });

  await test.step("4. Click 'Change Image' again and pick the .txt", async () => {
    if (app.failed) return;
    toasts = os.watchToasts(app);
    accept = (await app.page.locator(FILE).first().getAttribute('accept').catch(() => null)) ?? '';
    await app.note(`file input accept='${accept}'`);
    await app.page.locator(FILE).first().setInputFiles({ name: 'qa_store.txt', mimeType: 'text/plain', buffer: TXT });
    await app.note('picked qa_store.txt');
    await app.sleep(3);
  });

  await test.step('5. Read any message and the preview', async () => {
    if (app.failed) return;
    const said = await shownText(app, toasts);
    const now = await preview(app);
    await app.note(`message: ${said || '(none)'}; preview: ${now.slice(0, 80)}`);
    await app.screenshot('TC_COTH_078_txt');
    // refused = not selectable (accept limits the picker) or a message; either way the preview keeps the jpg
    expect(now, 'the .txt is refused: the preview keeps the jpg').toBe(jpg);
    expect(/image|jpe?g|png/i.test(accept) || /invalid|not an image|image only|only image|format|file type|jpg|jpeg|png/i.test(said),
      `the .txt is refused: not selectable (accept='${accept}') or a message`).toBe(true);
  });

  await test.step('6. Press Esc (do not save) or restore the original image', async () => {
    await os.home(app);
    if (app.failed) return;
    expect(sent(), 'nothing was saved: no store save request was sent').toEqual([]);
  });
});
