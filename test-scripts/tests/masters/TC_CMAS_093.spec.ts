// TC_CMAS_093: Agency marked Main Group with a parent is refused by the server   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run): it never picked an Under Company, so it did not test a parent with Main Group Yes.
// Company: QA Billing General (sheet). Setting: Agency subgroup required? (select#ddl7033, QA value No) = Yes with
// app.setSetting and a page reload; the fixture puts the original value back after the test.
// Test data the script makes itself: parent agency QA_Agency_093_<time> (the sheet's QA_Agency_1); the new agency is
// QA_SubAgency_MG_093_<time> (the sheet's QA_SubAgency_MG).
// Screens: Main Group #drpMainGroup (Yes / No), Under Company = control parentlinkid (typeahead; mainGroupOnChange
// enables / clears it; CreateItemCompanyComponent, code-kb).
// Expected (sheet): either the screen clears / disables Under Company when Main Group = Yes, or the save is refused by the
// server (ErrItemCompanyparentandmaingroup, text UNVERIFIED); no agency is saved with both Main Group = Yes and a parent.
// Destructive: creates one agency (and the second one only if the app saves it); all deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const COMPANY = 'QA Billing General';
const MAIN_GROUP = '#drpMainGroup';
const UNDER = '[formcontrolname="parentlinkid"]';
const OPTION = (t: string) => `xpath=(//*[@role="option" or contains(@class,"dropdown-item") or self::li][normalize-space()="${t}"])[1]`;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Agency marked Main Group with a parent is refused by the server → Main Group No + Under Company QA_Agency_1 → Main Group Yes → Under Company cleared / disabled, or F10 refused → never saved with both',
  { tag: ['@TC_CMAS_093', '@p3', '@masters', '@agency'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_093', createsData: true });
  const parent = os.freshName('QA_Agency_093');
  const name = os.freshName('QA_SubAgency_MG_093');
  let under = '';
  let enabled = true;

  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Agency Master = Yes');
      await createAgency(app, parent);   // precondition: QA_Agency_1 exists
      await app.setSetting('Agency subgroup required? = Yes');
      await app.reload();
      await app.sleep(6);
    });

    await test.step("2-3. Open Master > Inventory Master > Agency (the menu may be renamed 'Company' through Control Room; the list window is titled 'Agency List' / 'Company List'); click 'Create' - the 'Create Agency' window opens", async () => {
      await agencyList(app);
      await agencyCreateForm(app);
    });

    await test.step('4. Type Agency Name QA_SubAgency_MG', async () => {
      await app.fill('#txtCName', name, { note: `Agency Name ${name}` });
    });

    await test.step('5. Set Main Group = No and pick Under Company = QA_Agency_1', async () => {
      await app.select(MAIN_GROUP, 'No', { note: 'Main Group No' });
      await app.sleep(1);
      await app.fill(UNDER, parent, { note: `Under Company: type ${parent}` });
      await app.sleep(2);
      await app.click(OPTION(parent), { insideModal: true, note: `Pick ${parent}` });
      await app.sleep(1);
      await app.assertValue(UNDER, parent, { note: `Under Company ${parent}` });
    });

    await test.step('6. Change Main Group to Yes', async () => {
      await app.select(MAIN_GROUP, 'Yes', { note: 'Main Group Yes' });
      await app.sleep(1.5);
    });

    await test.step('7. Look whether Under Company is cleared / disabled', async () => {
      const box = app.page.locator(UNDER).first();
      const shown = await box.isVisible().catch(() => false);
      under = shown ? (await box.inputValue().catch(() => '')).trim() : '';
      enabled = shown && (await box.isEnabled().catch(() => false));
      await app.note(`After Main Group = Yes: Under Company ${shown ? `shows '${under}', ${enabled ? 'enabled' : 'disabled'}` : 'is hidden'}`);
      await app.screenshot('TC_CMAS_093_main_group_yes');
    });

    await test.step('8. If Under Company still holds QA_Agency_1, press F10 and read the message', async () => {
      halt(app);
      if (under === parent && enabled) {
        const said = await f10(app);
        await app.note(`F10 with Main Group Yes and Under Company ${parent}: ${said}`);
        await app.screenshot('TC_CMAS_093_save');
        halt(app);
        expect(said, 'the save with Main Group = Yes and a parent is refused by the server').not.toMatch(/Saved Successfully/i);
      } else {
        await app.note('The screen cleared / disabled Under Company when Main Group = Yes: nothing to save (sheet branch 1)');
        expect(under === '' || !enabled, 'the screen clears / disables Under Company when Main Group = Yes').toBe(true);
      }
      await os.home(app);
      await agencyList(app);
      await searchAgency(app, name);
      halt(app);
      if (under === parent && enabled) {
        expect(await agencyRows(app, name), 'no agency is saved with both Main Group = Yes and a parent').toBe(0);
      }
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteAgency(app, name);
      await deleteAgency(app, parent);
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
