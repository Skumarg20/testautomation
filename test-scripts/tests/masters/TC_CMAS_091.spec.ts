// TC_CMAS_091: Modify and delete an unused Agency   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet; "any QA test company works"). Agency Master = Yes (QA value Yes; app.ensureSetting).
// Test data the script makes itself: agency QA_Agency_091_<time> (the sheet's QA_Agency_2, unused: made now, on no item),
// renamed to QA_Agency_091_<time>b (the sheet's QA_Agency_2b).
// Screens: see the local steps below (list Edit / Delete icons Grideditbtn / Griddeletetbtn as masters/TC_CMAS_090).
// Expected (sheet): after Update a save message and the list shows QA_Agency_2b (QA_Agency_2 no longer listed); after
// Delete + Yes a delete message; QA_Agency_2b is gone from the list.
// Destructive: creates, renames and deletes one agency (what is left is deleted in the clean-up).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const COMPANY = 'QA Billing General';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Modify and delete an unused Agency → QA_Agency_2 → Edit: name QA_Agency_2b → Update: saved, list shows only QA_Agency_2b → Delete → Yes: delete message, QA_Agency_2b gone',
  { tag: ['@TC_CMAS_091', '@p2', '@masters', '@agency'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_091', createsData: true });
  const name = os.freshName('QA_Agency_091');
  const renamed = `${name}b`;
  let said = '';

  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Agency Master = Yes');
      await createAgency(app, name);   // precondition: QA_Agency_2 exists and no item uses it
    });

    await test.step("2. Open Master > Inventory Master > Agency (the menu may be renamed 'Company' through Control Room; the list window is titled 'Agency List' / 'Company List')", async () => {
      await agencyList(app);
    });

    await test.step('3. Search QA_Agency_2 and click Edit in the Action column', async () => {
      await editAgency(app, name);
      await app.assertValue('#txtCName', name);
    });

    await test.step("4. Change 'Agency Name' to QA_Agency_2b", async () => {
      await app.press('Control+a', { target: '#txtCName' });
      await app.fill('#txtCName', renamed, { note: `Agency Name ${renamed}` });
    });

    await test.step('5. Press F10 / click Update', async () => {
      said = await f10(app);
      await app.note(`Update: ${said}`);
      halt(app);
      expect(said, 'after Update a save message is shown').toMatch(/(saved|updated) successfully/i);
      await os.home(app);
    });

    await test.step('6. Search QA_Agency_2b in the list', async () => {
      await agencyList(app);
      await searchAgency(app, renamed);
      halt(app);
      expect(await agencyRows(app, renamed), 'the list shows QA_Agency_2b').toBe(1);
      await searchAgency(app, name);
      halt(app);
      expect(await agencyRows(app, name), 'QA_Agency_2 is no longer listed').toBe(0);
      await searchAgency(app, renamed);
    });

    await test.step('7-8. Click Delete on QA_Agency_2b; click Yes', async () => {
      said = await deleteAgency(app, renamed);
      await app.note(`Delete: ${said}`);
      await app.screenshot('TC_CMAS_091_deleted');
      halt(app);
      expect(said, 'after Delete + Yes a delete message is shown').toMatch(/deleted? successfully/i);
    });

    await test.step('9. Search QA_Agency_2 in the list', async () => {
      await agencyList(app);
      await searchAgency(app, name);
      halt(app);
      expect(await agencyRows(app, renamed), 'QA_Agency_2b is gone from the list').toBe(0);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteAgency(app, renamed);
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
