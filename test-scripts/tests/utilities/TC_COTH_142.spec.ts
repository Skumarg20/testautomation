// TC_COTH_142: Enter Partner Code with blank or invalid code is not accepted   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Settings gear a#aControlRoomSetting -> 'Dashboard Setting' (TC_COMP_015, passed). The partner code box is the first
// text box after the caption 'Enter Partner Code', its button the first 'Submit' after it. API User/updatePartnerCode
// (UserController.cs:580-609). Messages are read from toasts (.notifier__notification, os.watchToasts) and open windows.
// QUESTION: the blank / invalid messages are not documented (sheet: UNVERIFIED); the script asserts that a message is
// shown for INVALID999, that no message says success, and that no partner code is kept - not the wording.
// Company: QA GST Billing General (os.COMPANY). Never a real partner code: only blank and 'INVALID999'.
// Test data: none. Not destructive (both submits must be refused).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const CODE = 'xpath=(//*[normalize-space(text())="Enter Partner Code"]/following::input[not(@type="hidden") and not(@type="checkbox")])[1]';
const SUBMIT = 'xpath=(//*[normalize-space(text())="Enter Partner Code"]/following::button[normalize-space()="Submit"])[1]';

/** Text of every open window plus the field's own validation text near the box. */
async function shownMessages(app: App): Promise<string> {
  return app.page.evaluate(() => ([...document.querySelectorAll('ngb-modal-window .modal-body, .invalid-feedback, .text-danger, .error, [class*="alert"]')] as HTMLElement[])
    .filter((e) => e.getClientRects().length).map((e) => (e.innerText || '').trim()).filter(Boolean).join(' | '));
}

async function submit(app: App, code: string): Promise<string> {
  const toasts = os.watchToasts(app);
  const before = new Set((await shownMessages(app)).split(' | '));   // a message left from the last submit does not count
  await app.click(CODE, { note: 'Partner code box' });
  await app.press('Control+a');
  await app.press('Delete');
  if (code) await app.fill(CODE, code, { note: `Partner code ${code}` });
  await app.click(SUBMIT, { note: 'Submit' });
  await app.sleep(3);
  const fresh = (await shownMessages(app)).split(' | ').filter((m) => m && !before.has(m)).join(' | ');
  const said = `${await toasts()} ${fresh}`.trim();
  await app.note(`Submit '${code}': ${said || '(no message)'}`);
  return said;
}

async function openSettings(app: App): Promise<void> {
  await os.home(app);
  await app.click('#aControlRoomSetting', { note: 'Settings icon (Dashboard Setting)' });
  await app.waitText('Dashboard Setting');
  await app.sleep(1);
}

test('Enter Partner Code with blank or invalid code is not accepted',
  { tag: ['@TC_COTH_142', '@p3', '@utilities', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_142', createsData: false });
  let blank = '';
  let invalid = '';

  await test.step('1. Click Settings icon (Dashboard Setting)', async () => {
    await app.useCompany(os.COMPANY);
    await openSettings(app);
    await app.assertValue(CODE, '', { note: 'precondition: no partner linked (the box is empty)' });
  });

  await test.step("2. Leave 'Enter Partner Code' blank and click 'Submit'", async () => {
    blank = await submit(app, '');
  });

  await test.step('3. Read the message', async () => {
    expect(blank, 'blank submit is refused: no success message').not.toMatch(/success/i);
    await app.assertText('Dashboard Setting', { note: 'the window stays open (nothing accepted)' });
    await app.assertValue(CODE, '', { note: 'nothing was taken as a partner code' });
  });

  await test.step("4. Type 'INVALID999' and click 'Submit'", async () => {
    invalid = await submit(app, 'INVALID999');
    await app.screenshot('TC_COTH_142_invalid');
  });

  await test.step('5. Read the message', async () => {
    expect(invalid, 'INVALID999 shows an error message').not.toBe('');
    expect(invalid, 'INVALID999: no success message').not.toMatch(/success/i);
  });

  await test.step('6. Close with Esc, reopen Settings and look at the partner code field', async () => {
    await app.click('xpath=(//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok"])[last()]', { optional: true, insideModal: true, note: 'Close the message (when it is a window)' });
    await app.press('Escape', { note: 'Esc' });
    await app.sleep(1.5);
    await openSettings(app);
    await app.assertValue(CODE, '', { note: 'no partner is linked: the partner code field is empty again' });
    await app.assertNoText('INVALID999');
    await app.press('Escape');
  });

  await os.home(app);
});
