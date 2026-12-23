// TC_CRM_011: Jira: "prescription reminder object reference error"   (P2; Jira MBC-12606)
// Source: test-cases/library/crm.yaml (title, priority) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself (precondition "at least one prescription exists"): a NEW patient QA_Patient_CRM_011_<time>
// (test mobile 9000000xxx), the item QA_Item_Prescription (created if missing) and a prescription for 1 day.
// QUESTION: the reminder is expected to list a prescription saved for 1 day (as TC_CRM_012 expects); not seen live.
// QUESTION: the Jira gives no reproduction steps and the screen's period / filter controls were never seen: step 3 uses a
// <select> or a period button when the screen offers one (the sheet: "if offered"), and reloads the screen either way.
// "Send SMS" is never pressed; SMS / WhatsApp / OTP / e-mail requests are aborted and the test asserts none went out.
// Destructive: saves a patient and a prescription (only data made here; the prescription stays in the reminder list).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Request, Route } from '@playwright/test';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as td from '../../lib/testData';
import { settings } from '../../lib/config';
// ---------------------------------------------------------------- local helpers (CRM screens)
// Sidebar selectors from ai-projects e2e/pages/accounting/accounting_menu.py + pages/crm/crm_menu.py (seen live 09/10-Oct-2026):
// the sidebar is div.lft-cmp (toggle span.lft-toggle-bar), each group is an li.grandParent whose link is named
// "<icon alt> <label>" (e.g. "CRM CRM"), its entries are the links of the group's inner list.
const CRM_LINK = /^(CRM )?CRM$/;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pad2 = (n: number) => String(n).padStart(2, '0');
/** A made-up test mobile number (9000000xxx): never a real customer's. */
const fakeMobile = () => `9000000${String(Math.floor(Math.random() * 1000)).padStart(3, '0')}`;

/** Open an app path by URL. Not app.goto: its not-authorized check SKIPS the test, and here that page must FAIL it. */
async function openPath(app: App, p: string): Promise<void> {
  await app.note(`Open ${p} by URL`);
  await app.page.goto(`${settings.BASE_URL}${p}`, { waitUntil: 'domcontentloaded' });
  await app.page.waitForLoadState('load').catch(() => undefined);
  await app.sleep(3);
}

/** Is the app's not-authorized / access-denied page shown? */
async function notAuthorizedShown(app: App): Promise<boolean> {
  if (await app.page.locator('error-page >> visible=true').count().catch(() => 0)) return true;
  const body = (await app.page.innerText('body').catch(() => '')).toLowerCase();
  return /not authori[sz]ed|access denied|don't have (the )?permission/.test(body);
}

/** The h1 heading of the open screen. */
const heading = (app: App, name: string | RegExp) => app.page.getByRole('heading', { name, level: 1 });

function crmSection(app: App) {
  return app.page.locator('li.grandParent').filter({ has: app.page.getByRole('link', { name: CRM_LINK }) }).first();
}

/** Open the left sidebar (menu icon) if it is collapsed. */
async function openSidebar(app: App): Promise<void> {
  const side = app.page.locator('div.lft-cmp').first();
  if (!(await side.isVisible().catch(() => false))) {
    await app.click('span.lft-toggle-bar', { note: 'Open the left sidebar (menu icon)' });
    await app.sleep(1.5);
  }
  await expect(side, 'the left sidebar is open').toBeVisible({ timeout: 15000 });
}

/** Click the "CRM" group until its entries show (the first click can be eaten by the menu animation). */
async function expandCrm(app: App): Promise<void> {
  const group = app.page.getByRole('link', { name: CRM_LINK }).first();
  await expect(group, 'a "CRM" group is present in the sidebar').toBeVisible({ timeout: 30000 });
  const entries = crmSection(app).getByRole('list').getByRole('link');
  for (let i = 0; i < 3 && !(await entries.first().isVisible().catch(() => false)); i++) {
    await group.click();
    await app.sleep(1.5);
  }
  await expect(entries.first(), 'the CRM group is expanded and shows its entries').toBeVisible({ timeout: 10000 });
}

/** The entries listed under CRM, top to bottom. */
async function crmEntries(app: App): Promise<string[]> {
  await openSidebar(app);
  await expandCrm(app);
  const links = crmSection(app).getByRole('list').getByRole('link');
  return (await links.allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

/** Sidebar: CRM > `entry` (fails when the entry is not listed). */
async function openCrmEntry(app: App, entry: string): Promise<void> {
  await openSidebar(app);
  await expandCrm(app);
  const link = crmSection(app).getByRole('link', { name: new RegExp(`^(${esc(entry)} )?${esc(entry)}$`) }).first();
  await expect(link, `CRM > ${entry} is in the sidebar`).toBeVisible({ timeout: 15000 });
  await link.click();
  await app.sleep(3);
}

/** Is `entry` listed under CRM right now? */
async function crmHas(app: App, entry: string): Promise<boolean> {
  return (await crmEntries(app)).some((e) => e.toLowerCase() === entry.toLowerCase());
}

/** Wait (at most `ms`) until the toasts seen so far match `re`; returns all toasts seen. */
async function toastMatching(app: App, read: () => Promise<string>, re: RegExp, ms = 20000): Promise<string> {
  let t = '';
  for (let w = 0; w <= ms; w += 500) {
    t = await read();
    if (re.test(t)) break;
    await app.page.waitForTimeout(500);
  }
  return t;
}
// ---------------------------------------------------------------- no real messages from a test
// A test never sends a WhatsApp / SMS / OTP / e-mail / campaign message: such requests are aborted in the browser,
// and the test asserts at its end that none of them went out.
const MESSAGE_URL = /whatsapp|wa\.me|send[-_]?sms|bulksms|smstemplate|\/sms\/|(send|check|verify|generate|resend)[-_]?otp|otp[-_/]?(send|verify)|send[-_]?e?mail|\/email\/|campaign|broadcast/i;
type Guard = { tried: () => number; sent: () => number; stop: () => Promise<void> };
async function blockMessages(app: App): Promise<Guard> {
  let tried = 0;
  let sent = 0;
  const onDone = (req: Request) => { if (MESSAGE_URL.test(req.url())) sent++; };
  const handler = async (route: Route) => {
    tried++;
    console.log(`  [no-message guard] ABORTED ${route.request().method()} ${route.request().url().split('?')[0].slice(0, 120)}`);
    await route.abort();
  };
  await app.page.route(MESSAGE_URL, handler);
  app.page.on('requestfinished', onDone);
  return {
    tried: () => tried,
    sent: () => sent,
    stop: async () => {
      app.page.off('requestfinished', onDone);
      await app.page.unroute(MESSAGE_URL, handler).catch(() => undefined);
    },
  };
}
// ---------------------------------------------------------------- local helpers (Prescription)
// Prescription Reminder: /report/crm/prescription/cm-default, h1 "Prescription Reminder", grid columns (tick box),
// Patient, Address, Contact No., Due On., Over Due, Prescribed By, Sms; "Send SMS" (a title) is shown only while a row
// is ticked (prescription.reminder.component.ts:230-240). Seen live 12-Oct-2026: ai-projects
// e2e/pages/notifications_export/prescription_reminder_page.py. Send SMS is NEVER pressed by these tests.
// Patient master /chemist/patient (F2 opens the add-patient window, boxes formcontrolname MobileNo / Name) and Create
// Prescription Master /chemist/prescription-create (#txtPresForDay, "---Search Here---" patient window, item cell
// #precription [col-id="itemLinkID"], Save): pages/notifications_export/patient_form.py, prescription_master_page.py
// (from the code, not seen live).
const REMINDER_PATH = '/report/crm/prescription/cm-default';
const REMINDER_COLUMNS = ['Patient', 'Address', 'Contact No.', 'Due On.', 'Over Due', 'Prescribed By', 'Sms'];
const PRES_ITEM = 'QA_Item_Prescription';
const sendSms = (app: App) => app.page.getByTitle('Send SMS', { exact: true }).or(app.page.getByRole('button', { name: 'Send SMS' }));

/** CRM > Prescription Reminder when listed, else its URL (the sheet's own alternative). */
async function openReminder(app: App): Promise<void> {
  if (await crmHas(app, 'Prescription Reminder')) await openCrmEntry(app, 'Prescription Reminder');
  else {
    await app.note('Prescription Reminder is not listed under CRM: opened by its URL, as the sheet allows');
    await openPath(app, REMINDER_PATH);
  }
  await expect(heading(app, 'Prescription Reminder'), 'heading "Prescription Reminder"').toBeVisible({ timeout: 60000 });
  expect(await notAuthorizedShown(app), 'Prescription Reminder does not show the not-authorized page').toBe(false);
  await app.sleep(3);
}

/** Visible column header texts of the reminder grid, left to right. */
async function reminderHeaders(app: App): Promise<string[]> {
  return app.page.evaluate(() => [...document.querySelectorAll('.ag-header-cell')]
    .filter((h) => !h.closest('ngb-modal-window') && (h as HTMLElement).getClientRects().length > 0)
    .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)
    .map((h) => ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()));
}

/** Every filled row of the reminder grid as header -> text. */
async function reminderRows(app: App): Promise<Record<string, string>[]> {
  return app.page.evaluate(() => {
    const head: Record<string, string> = {};
    document.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
      if (h.closest('ngb-modal-window')) return;
      const t = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      if (t) head[h.getAttribute('col-id')!] = t;
    });
    const rows: Record<string, Record<string, string>> = {};
    document.querySelectorAll('[role=row][row-index] [col-id]').forEach((c) => {
      if (c.closest('ngb-modal-window')) return;
      const idx = c.closest('[row-index]')!.getAttribute('row-index')!;
      const id = c.getAttribute('col-id')!;
      const v = ((c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      rows[idx] = rows[idx] || {};
      if (head[id]) rows[idx][head[id]] = v;
    });
    return Object.values(rows).filter((r) => Object.values(r).some((v) => v));
  });
}

/** Tick (or untick) the reminder row of `patient`. */
async function tickPatient(app: App, patient: string): Promise<void> {
  await app.click(`xpath=(//div[@role="row"][@row-index=(//div[@role="row"][.//div[@col-id][normalize-space()="${patient}"]])[1]/@row-index]//*[contains(@class,"ag-selection-checkbox") or self::input[@type="checkbox"]])[1]`,
    { note: `Tick box of ${patient}` });
  await app.sleep(1.5);
}

/** Chemist > Patient, F2: a NEW patient `name` with a test mobile (9000000xxx), saved with F10. */
async function createPatient(app: App, name: string): Promise<void> {
  await openPath(app, '/chemist/patient');
  await app.sleep(2);
  await app.press('F2', { note: 'F2: new patient' });
  const win = 'ngb-modal-window';
  await expect(app.page.locator(`${win} input[formcontrolname="Name"]`).first(), 'the add-patient window is open').toBeVisible({ timeout: 15000 });
  await app.fill(`${win} input[formcontrolname="MobileNo"]`, fakeMobile(), { insideModal: true, note: 'Mobile No. (test number)' });
  await app.fill(`${win} input[formcontrolname="Name"]`, name, { insideModal: true, note: `Patient ${name}` });
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'Save with F10' });
  const t = await toastMatching(app, toasts, /Record Saved Successfully/i, 30000);
  expect(t, `patient ${name} is saved`).toMatch(/Record Saved Successfully/i);
  await app.sleep(2);
}

/** Chemist > Create Prescription Master: Pres. for Days `days`, patient `patient`, one item line `item`, Save.
 *  Returns the toasts seen after Save. */
async function createPrescription(app: App, patient: string, item: string, days: number): Promise<string> {
  await openPath(app, '/chemist/prescription-create');
  await expect(heading(app, /Create\s+Prescription Master/), 'Create Prescription Master is open').toBeVisible({ timeout: 60000 });
  await app.fill('#txtPresForDay', days, { note: `Pres. for Days = ${days}` });
  await app.click('xpath=(//button[normalize-space()="---Search Here---"])[1]', { note: '---Search Here---' });
  await app.sleep(2);
  await app.page.keyboard.type(patient);
  await app.sleep(2);
  await app.press('Enter', { note: `Take ${patient}` });
  await app.sleep(2);
  await expect(app.page.locator('input[formcontrolname="patientName"]').first(), `patient ${patient} is on the prescription`).toHaveValue(patient, { timeout: 15000 });
  await app.click('xpath=(//*[@id="precription"]//div[@col-id="itemLinkID"])[1]', { note: 'Item cell of line 1' });
  await app.page.keyboard.type(item);
  await app.sleep(2);
  await app.press('Enter', { note: `Item ${item}` });
  await app.sleep(2);
  if (await os.seen(app, 'Select Item')) {
    await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true, note: `Row ${item}` });
    await app.press('Enter', { note: `Take ${item}` });
    await app.sleep(2);
  }
  await expect(app.page.locator(`xpath=(//*[@id="precription"]//div[@col-id="itemLinkID"][contains(.,"${item}")])[1]`), `line 1 is ${item}`).toBeVisible({ timeout: 10000 });
  const toasts = os.watchToasts(app);
  await app.click('xpath=(//button[contains(normalize-space(),"Save")][not(ancestor::ngb-modal-window)])[1]', { note: 'Save' });
  return toastMatching(app, toasts, /Record Saved Successfully/i, 30000);
}

/** dd-mm-yyyy of today + `days`. */
function dayDmy(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()}`;
}
/** '16-12-2026' / '16/12/2026' / '16 Dec 2026' -> '16-12-2026' ('' when no date). */
function dmyOf(t: string): string {
  const m = /(\d{1,2})[-/ ](\d{1,2}|[A-Za-z]{3})[-/ ](\d{4})/.exec(String(t ?? ''));
  if (!m) return '';
  const mon = /\d/.test(m[2]) ? parseInt(m[2], 10)
    : ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(m[2].toLowerCase()) + 1;
  return `${pad2(parseInt(m[1], 10))}-${pad2(mon)}-${m[3]}`;
}

const OBJ_REF = /Object reference not set to an instance of an object/i;

test('Jira: "prescription reminder object reference error"',
  { tag: ['@TC_CRM_011', '@p2', '@crm', '@prescription-reminder', '@jira'] }, async ({ app }) => {
  app.meta({ id: 'TC_CRM_011', createsData: true });
  const patient = os.freshName('QA_Patient_CRM_011');
  const guard = await blockMessages(app);
  let toasts: () => Promise<string> = async () => '';
  try {
    await app.useCompany('QA Chemist');
    // precondition data: one prescription of a new test patient
    await td.ensureItem(app, PRES_ITEM);
    await createPatient(app, patient);
    expect(await createPrescription(app, patient, PRES_ITEM, 1), 'the precondition prescription is saved').toMatch(/Record saved successfully/i);
    await os.home(app);

    await test.step('1. Open CRM > Prescription Reminder', async () => {
      toasts = os.watchToasts(app);
      await openReminder(app);
    });

    await test.step('2. Wait for the grid to load', async () => {
      await app.sleep(3);
      expect(await os.seen(app, 'Object reference not set'), 'the screen loads without "Object reference not set to an instance of an object"').toBe(false);
      expect(await toasts(), 'no error toast at load').not.toMatch(/error|exception|object reference|went wrong/i);
      expect((await reminderRows(app)).some((r) => r['Patient'] === patient), `the test patient ${patient} is listed`).toBe(true);
    });

    await test.step('3. Change the period / filter if offered and reload', async () => {
      const sel = app.page.locator('main select >> visible=true').first();
      const period = app.page.getByRole('button', { name: /Last \d+ Days|This Month|Today|Period/i }).first();
      if (await sel.count()) {
        const opts = await sel.locator('option').allInnerTexts();
        await app.note(`Filter offered: ${opts.join(', ')}`);
        if (opts.length > 1) await sel.selectOption({ index: 1 });
      } else if (await period.isVisible().catch(() => false)) {
        await app.note(`Period button offered: ${await period.innerText()}`);
        await period.click();
        await app.sleep(1.5);
        await app.press('Escape', { note: 'Close the period choice (it was only opened)' });
      } else {
        await app.note('No period / filter is offered on this screen: reload only');
      }
      await app.sleep(3);
      await app.page.reload({ waitUntil: 'domcontentloaded' });
      await expect(heading(app, 'Prescription Reminder'), 'the reminder reloads').toBeVisible({ timeout: 60000 });
      await app.sleep(3);
      expect(await os.seen(app, 'Object reference not set'), 'no "Object reference" error after the filter change').toBe(false);
      expect(await toasts(), 'no error toast at filter change').not.toMatch(/error|exception|object reference|went wrong/i);
    });

    await test.step('4. Tick one row (do not press Send SMS)', async () => {
      await tickPatient(app, patient);
      await expect(sendSms(app).first(), 'ticking a row shows "Send SMS"').toBeVisible({ timeout: 15000 });
      expect(await toasts(), 'no error toast at tick').not.toMatch(OBJ_REF);
    });

    await test.step('5. Untick it and close with Esc', async () => {
      await tickPatient(app, patient);
      await expect(sendSms(app), 'unticking hides "Send SMS"').toHaveCount(0, { timeout: 15000 });
      await app.press('Escape', { note: 'Close with Esc' });
      await app.click('#btnYes >> visible=true', { optional: true, insideModal: true, note: 'Yes (if asked)' });
      await app.sleep(2);
      expect(await toasts(), 'no error toast at all').not.toMatch(/error|exception|object reference|went wrong/i);
    });

    await os.home(app);
    expect(guard.sent(), 'no SMS / WhatsApp / OTP / e-mail request left the browser').toBe(0);
  } finally {
    await guard.stop();
  }
});
