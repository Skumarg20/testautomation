// TC_CMAS_087: Create an Agency with name only and defaults   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet; "any QA test company works"). Precondition 'Agency Required ?' = Yes: the agency
// master itself is on with Agency Master = Yes (select#ddl1020, QA value Yes; app.ensureSetting).
// Test data the script makes itself: agency QA_Agency_087_<time> (the sheet's QA_Agency_1 - "no agency named QA_Agency_1
// exists" holds for a fresh name every run).
// Screens: see the local steps below. Invoice Printing Index / Dump Days = form controls billprint / dumpdays (defaults
// 1 and 60 in CreateItemCompanyComponent, code-kb). When they sit under 'More Option' on the edit form, More Option is
// ticked there only to read them (the form is closed with Esc, nothing saved).
// Expected (sheet): 'Record Saved Successfully'; QA_Agency_1 listed; Invoice Printing Index = 1 and Dump Days = 60.
// Destructive: creates an agency; it is deleted at the end (fresh names make that safe).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const COMPANY = 'QA Billing General';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const BILLPRINT = '[formcontrolname="billprint"]';
const DUMPDAYS = '[formcontrolname="dumpdays"]';

test('Create an Agency with name only and defaults → Agency > Create → Agency Name only → F10 → Record Saved Successfully → listed → reopened: Invoice Printing Index 1, Dump Days 60',
  { tag: ['@TC_CMAS_087', '@p2', '@masters', '@agency'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_087', createsData: true });
  const name = os.freshName('QA_Agency_087');
  let said = '';

  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Agency Master = Yes');
    });

    await test.step("2. Open Master > Inventory Master > Agency (the menu may be renamed 'Company' through Control Room; the list window is titled 'Agency List' / 'Company List')", async () => {
      await agencyList(app);
    });

    await test.step("3. Click 'Create' - the 'Create Agency' window opens", async () => {
      await agencyCreateForm(app);
    });

    await test.step("4. In 'Agency Name' type QA_Agency_1", async () => {
      await app.fill('#txtCName', name, { note: `Agency Name ${name}` });
    });

    await test.step('5. Leave every other field as it is (do not tick More Option)', async () => {
      await app.note('Every other field is left as it is; More Option is not ticked');
    });

    await test.step('6. Press F10 (or click Save)', async () => {
      said = await f10(app);
      await app.note(`Save: ${said}`);
      halt(app);
      expect(said, "a 'Record Saved Successfully' message is shown").toMatch(/Record Saved Successfully/i);
      await os.home(app);
    });

    await test.step('7. In the Agency list search QA_Agency_1', async () => {
      await agencyList(app);
      await searchAgency(app, name);
      await app.screenshot('TC_CMAS_087_list');
      halt(app);
      expect(await agencyRows(app, name), 'QA_Agency_1 is listed in the Agency list').toBe(1);
    });

    await test.step("8. Open QA_Agency_1 for edit and read 'Invoice Printing Index' and 'Dump Days'", async () => {
      await editAgency(app, name);
      if (!(await app.page.locator(BILLPRINT).first().isVisible().catch(() => false))) {
        await app.click('#drpMoreOption', { note: 'More Option (to read the two fields; nothing is saved)' });
        await app.sleep(1.5);
      }
      const bp = (await app.page.locator(BILLPRINT).first().inputValue().catch(() => '(no box)')).trim();
      const dd = (await app.page.locator(DUMPDAYS).first().inputValue().catch(() => '(no box)')).trim();
      await app.note(`Invoice Printing Index '${bp}', Dump Days '${dd}'`);
      await app.screenshot('TC_CMAS_087_defaults');
      halt(app);
      expect(bp, 'the Invoice Printing Index box is there').not.toBe('(no box)');
      expect(dd, 'the Dump Days box is there').not.toBe('(no box)');
      expect(os.num(bp), 'Invoice Printing Index = 1 (default)').toBe(1);
      expect(os.num(dd), 'Dump Days = 60 (default)').toBe(60);
    });

    await test.step('9. Press Esc to close without changes', async () => {
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteAgency(app, name);
      await os.home(app);
    });
  }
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
