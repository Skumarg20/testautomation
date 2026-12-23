// TC_CMAS_092: Agency subgroup required? = Yes shows Main Group and Under Company   (P3)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Replaces the old AI script (never run): it never saved the sub-agency nor read Under Company back, and had no parent
// agency of its own.
// Company: QA Billing General (sheet). Setting: Agency subgroup required? (select#ddl7033, QA value No) with app.setSetting
// and a page reload; the fixture puts the original value back after the test (sheet step 11 sets it back to No).
// Known issue (control_room.yaml): MBC-4423 'Agency subgroup required' not saved from Control Room (Esc) - the quick change
// is used; the step fails if the setting is not taken.
// Test data the script makes itself: parent agency QA_Agency_092_<time> (the sheet's QA_Agency_1) and the sub-agency
// QA_SubAgency_092_<time> (the sheet's QA_SubAgency_1).
// Screens: Main Group #drpMainGroup (Yes / No), Under Company = control parentlinkid (a typeahead, label 'Under Company';
// shown only when isSubGroup != 'F'; CreateItemCompanyComponent, code-kb).
// Expected (sheet): with Yes - Main Group and Under Company visible, Under Company enabled when Main Group = No;
// QA_SubAgency_1 saves ('Record Saved Successfully') and shows Under Company = QA_Agency_1; with No - Main Group and Under
// Company are not shown on Create Agency.
// Destructive: creates two agencies; both are deleted at the end (sub-agency first).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const COMPANY = 'QA Billing General';
const MAIN_GROUP = '#drpMainGroup';
const UNDER = '[formcontrolname="parentlinkid"]';
const UNDER_LABEL = 'xpath=//*[normalize-space(text())="Under Company"]';
const OPTION = (t: string) => `xpath=(//*[@role="option" or contains(@class,"dropdown-item") or self::li][normalize-space()="${t}"])[1]`;
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const visible = async (app: App, sel: string) => app.page.locator(sel).first().isVisible().catch(() => false);

test('Agency subgroup required? = Yes shows Main Group and Under Company → Yes: both shown, Under Company enabled with Main Group No → QA_SubAgency_1 under QA_Agency_1 saved and read back → No: both hidden',
  { tag: ['@TC_CMAS_092', '@p3', '@masters', '@agency'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_092', createsData: true });
  const parent = os.freshName('QA_Agency_092');
  const sub = os.freshName('QA_SubAgency_092');
  let said = '';

  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Agency Master = Yes');
      await createAgency(app, parent);   // precondition: QA_Agency_1 exists
    });

    await test.step("2. Settings > Control Room > Configure, search 'subgroup', set 'Agency subgroup required?' = Yes, Esc, Save, Ok", async () => {
      await app.setSetting('Agency subgroup required? = Yes');
      await app.reload();
      await app.sleep(6);
    });

    await test.step("3-4. Open Master > Inventory Master > Agency (the menu may be renamed 'Company' through Control Room; the list window is titled 'Agency List' / 'Company List'); click 'Create' - the 'Create Agency' window opens", async () => {
      await agencyList(app);
      await agencyCreateForm(app);
    });

    await test.step("5. Check that the 'Main Group' and 'Under Company' fields are shown", async () => {
      await app.screenshot('TC_CMAS_092_yes');
      halt(app);
      expect(await visible(app, MAIN_GROUP), 'With Yes: Main Group is visible').toBe(true);
      expect(await visible(app, UNDER_LABEL), 'With Yes: Under Company is visible').toBe(true);
    });

    await test.step('6. Type Agency Name QA_SubAgency_1', async () => {
      await app.fill('#txtCName', sub, { note: `Agency Name ${sub}` });
    });

    await test.step('7. Set Main Group = No', async () => {
      await app.select(MAIN_GROUP, 'No', { note: 'Main Group No' });
      await app.sleep(1);
      halt(app);
      expect(await app.page.locator(UNDER).first().isEnabled().catch(() => false), 'Under Company is enabled when Main Group = No').toBe(true);
    });

    await test.step("8. In 'Under Company' pick QA_Agency_1", async () => {
      await app.fill(UNDER, parent, { note: `Under Company: type ${parent}` });
      await app.sleep(2);
      await app.click(OPTION(parent), { insideModal: true, note: `Pick ${parent}` });
      await app.sleep(1);
      await app.assertValue(UNDER, parent, { note: `Under Company ${parent}` });
    });

    await test.step('9. Press F10 (or click Save)', async () => {
      said = await f10(app);
      await app.note(`Save: ${said}`);
      halt(app);
      expect(said, "QA_SubAgency_1 saves ('Record Saved Successfully')").toMatch(/Record Saved Successfully/i);
      await os.home(app);
    });

    await test.step('10. Reopen QA_SubAgency_1, read Under Company, Esc', async () => {
      await agencyList(app);
      await editAgency(app, sub);
      const under = (await app.page.locator(UNDER).first().inputValue().catch(() => '(no box)')).trim();
      await app.note(`Under Company of ${sub}: '${under}'`);
      await app.screenshot('TC_CMAS_092_reopened');
      halt(app);
      expect(under, 'QA_SubAgency_1 shows Under Company = QA_Agency_1').toBe(parent);
      await os.home(app);
    });

    await test.step('11. Set the Control Room setting back to No and save', async () => {
      await app.setSetting('Agency subgroup required? = No');
      await app.reload();
      await app.sleep(6);
    });

    await test.step('12. Open Agency > Create again and look for Main Group / Under Company', async () => {
      await agencyList(app);
      await agencyCreateForm(app);
      await app.screenshot('TC_CMAS_092_no');
      halt(app);
      expect(await visible(app, MAIN_GROUP), 'With No: Main Group is not shown on Create Agency').toBe(false);
      expect(await visible(app, UNDER_LABEL), 'With No: Under Company is not shown on Create Agency').toBe(false);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteAgency(app, sub);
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
