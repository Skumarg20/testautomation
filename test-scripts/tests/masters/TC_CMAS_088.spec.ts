// TC_CMAS_088: Agency saved with empty name is refused   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet; "any QA test company works"). Agency Master = Yes (QA value Yes; app.ensureSetting).
// Test data: none (nothing is to be saved).
// Screens: see the local steps below; the name box #txtCName is control cname, requiredWithMinLength('Agency Name') in code.
// Expected (sheet): save refused, no 'Record Saved Successfully'; the Agency Name field is marked invalid and the message
// names 'Agency Name' (required); no blank agency appears in the list.
// QUESTION: the QA companies caption the agency 'Company' (Agency Master caption, Create Item label 'Company'); if the
// message then says 'Company Name' the sheet's 'Agency Name' check fails - the sheet's words are asserted (wording UNVERIFIED).
// Destructive: no (a blank agency saved by mistake would be a defect; it is reported, not deleted by name).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const COMPANY = 'QA Billing General';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

/** Rows of the open Agency list whose name cell is empty, and all its rows. */
async function listCounts(app: App): Promise<{ rows: number; blank: number }> {
  return app.page.evaluate(() => {
    const rows = [...document.querySelectorAll('.ag-center-cols-container [role=row], .ag-body [role=row]')].filter((r) => !r.closest('.ag-header'));
    const uniq = [...new Set(rows)];
    const blank = uniq.filter((r) => {
      const c = [...r.querySelectorAll('[col-id]')].find((x) => /name/i.test(x.getAttribute('col-id') || ''));
      return c ? !((c as HTMLElement).innerText || '').trim() : false;
    }).length;
    return { rows: uniq.length, blank };
  }).catch(() => ({ rows: -1, blank: -1 }));
}

/** The validation texts drawn on the page now (under fields, in red). */
async function fieldMessages(app: App): Promise<string> {
  return app.page.evaluate(() => [...document.querySelectorAll('.invalid-feedback, .text-danger, .error, .err-msg, small, [class*="error"]')]
    .filter((e) => (e as HTMLElement).offsetParent !== null).map((e) => ((e as HTMLElement).innerText || '').trim()).filter(Boolean).join(' | '))
    .catch(() => '');
}

test("Agency saved with empty name is refused → Agency > Create → Agency Name empty → F10 → no 'Record Saved Successfully', Agency Name marked invalid and named in the message → no blank agency in the list",
  { tag: ['@TC_CMAS_088', '@p2', '@masters', '@agency'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_088', createsData: false });
  let said = '';
  let before = { rows: 0, blank: 0 };

  await test.step('1. Log in and open the QA Billing General company', async () => {
    await app.useCompany(COMPANY);
    await app.ensureSetting('Agency Master = Yes');
  });

  await test.step("2. Open Master > Inventory Master > Agency (the menu may be renamed 'Company' through Control Room; the list window is titled 'Agency List' / 'Company List')", async () => {
    await agencyList(app);
    before = await listCounts(app);
    await app.note(`List before: ${before.rows} rows, ${before.blank} with an empty name`);
  });

  await test.step("3. Click 'Create' - the 'Create Agency' window opens", async () => {
    await agencyCreateForm(app);
  });

  await test.step("4. Leave 'Agency Name' empty", async () => {
    await app.assertValue('#txtCName', '', { note: 'Agency Name is empty' });
  });

  await test.step('5. Press F10 (or click Save)', async () => {
    said = await f10(app);
  });

  await test.step('6. Look at the Agency Name field and any message', async () => {
    const shown = await fieldMessages(app);
    const invalid = await app.page.locator('#txtCName').first().evaluate((e) => e.classList.contains('ng-invalid')).catch(() => false);
    await app.note(`After F10: '${said}'; field messages '${shown}'; Agency Name ng-invalid = ${invalid}`);
    await app.screenshot('TC_CMAS_088_refused');
    halt(app);
    expect(said, "save is refused: no 'Record Saved Successfully'").not.toMatch(/Saved Successfully/i);
    expect(invalid, 'the Agency Name field is marked invalid').toBe(true);
    expect(`${said} | ${shown}`, "the message names 'Agency Name' (required)").toMatch(/Agency Name/i);
  });

  await test.step('7. Press Esc to close', async () => {
    await os.home(app);
    await agencyList(app);
    const after = await listCounts(app);
    await app.note(`List after: ${after.rows} rows, ${after.blank} with an empty name`);
    halt(app);
    expect(after.rows, 'the Agency list is read').toBeGreaterThan(0);
    expect(after.blank, 'no blank agency appears in the list').toBe(0);
    expect(after.rows, 'the list has no extra row').toBe(before.rows);
    await os.home(app);
  });
});
// ------------------------------------------------------------------------------------------------ local steps (Agency)
// Screen facts: backend/knowledge/inventory.yaml 'Company (Agency)' (#txtCName, #drpMainGroup, #drpMoreOption, F10);
// form controls cname / maingroup / parentlinkid / billprint (default 1) / dumpdays (default 60) from code-kb
// itemcompanycreate.component.ts (CreateItemCompanyComponent); menu search and list icons as masters/TC_CMAS_090.

const A_SEARCH = 'input[placeholder="Search here.."]';
const A_ROW = (n: string) => `//div[@role="row"][.//div[normalize-space()="${n}"]]`;

/** Master > Inventory Master > Agency through the side-menu search: the Agency (Company) List. */
async function agencyList(app: App): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Agency', { insideModal: true, note: 'Menu search: Agency' });
  await app.sleep(1.5);
  await app.click('xpath=//p[normalize-space()="Master / Inventory Master / Agency"]', { insideModal: true, note: 'Master > Inventory Master > Agency' });
  await app.waitText('List');
  await app.sleep(2);
}

async function searchAgency(app: App, name: string): Promise<void> {
  await app.fill(A_SEARCH, name, { note: `Search ${name}` });
  await app.sleep(2.5);
}

/** Rows of the open Agency list whose name cell is `name` (letter case and outer spaces ignored). */
async function agencyRows(app: App, name: string): Promise<number> {
  return app.page.evaluate((n) => [...document.querySelectorAll('[role=row]')]
    .filter((r) => !r.closest('.ag-header') && [...r.querySelectorAll('[col-id]')]
      .some((c) => ((c as HTMLElement).innerText || '').trim().toLowerCase() === n.trim().toLowerCase())).length,
  name).catch(() => 0);
}

/** In the Agency list: the 'Create' button (F2 when no button is drawn): the 'Create Agency' / 'Create Company' form. */
async function agencyCreateForm(app: App): Promise<void> {
  await app.click('xpath=//button[contains(normalize-space(.),"Create")]', { note: "'Create'" });
  await app.waitText('Create');
  await app.sleep(2);
  await app.assertVisible('#txtCName', { note: 'Agency Name box' });
}

/** F10 on the open form; the toasts and windows seen in the next 8 s. */
async function f10(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 (Save)' });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(1000);
  return `${await toasts()} ${(await om.windowsText(app)).replace(/\s+/g, ' ')}`.trim();
}

/** A new agency `name` (name only, defaults), saved and checked saved. */
async function createAgency(app: App, name: string): Promise<void> {
  await agencyList(app);
  await agencyCreateForm(app);
  await app.fill('#txtCName', name, { note: `Agency Name ${name}` });
  const said = await f10(app);
  await app.note(`Save of agency ${name}: ${said}`);
  halt(app);
  expect(said, `agency ${name} is saved`).toMatch(/Saved Successfully/i);
  await os.home(app);
}

/** In the open Agency list: the row's Edit icon. */
async function editAgency(app: App, name: string): Promise<void> {
  await searchAgency(app, name);
  await app.click(`xpath=${A_ROW(name)}//div[normalize-space()="${name}"]`, { note: `Row ${name}` });
  await app.click(`xpath=${A_ROW(name)}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${name}` });
  await app.sleep(2.5);
  await app.assertVisible('#txtCName', { note: 'the agency form is open' });
}

/** Clean-up: delete agency `name` when it is listed (Delete icon -> Yes). */
async function deleteAgency(app: App, name: string): Promise<string> {
  await agencyList(app);
  await searchAgency(app, name);
  if (!(await agencyRows(app, name))) return '';
  const toasts = os.watchToasts(app);
  await app.click(`xpath=${A_ROW(name)}//div[normalize-space()="${name}"]`, { note: `Row ${name}` });
  await app.click(`xpath=${A_ROW(name)}//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
  await app.waitText('Are you sure you want to delete');
  await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, note: 'Yes' });
  for (let i = 0; i < 24 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.sleep(1.5);
  return toasts();
}
