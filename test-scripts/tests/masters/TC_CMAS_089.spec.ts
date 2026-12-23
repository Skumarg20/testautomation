// TC_CMAS_089: Duplicate Agency name in another letter case is refused   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General (sheet; "any QA test company works"). Agency Master = Yes (QA value Yes; app.ensureSetting).
// Test data the script makes itself: agency QA_Agency_089_<time> (for the sheet's QA_Agency_1, which TC_CMAS_087 would have
// made); the duplicate typed is the same name in lower case with a trailing space ('qa_agency_089_<time> ').
// Screens: see the local steps below. Client check checkDuplicateAgencyName (lower-case, trimmed compare, on keyup / focus).
// Expected (sheet): the field is flagged as duplicate and focus returns to it; save refused, no 'Record Saved Successfully';
// only one QA_Agency_1 in the list.
// QUESTION: the duplicate message text is UNVERIFIED; "flagged" is taken as the box marked ng-invalid or a message with
// 'duplicate' / 'already' / 'exist'.
// Destructive: creates one agency; it is deleted at the end (with a duplicate, if the app saved one anyway).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const COMPANY = 'QA Billing General';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test("Duplicate Agency name in another letter case is refused → existing QA_Agency_1 → Create 'qa_agency_1 ' → Tab: flagged duplicate, focus back → F10 refused → only one QA_Agency_1 listed",
  { tag: ['@TC_CMAS_089', '@p2', '@masters', '@agency'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_089', createsData: true });
  const name = os.freshName('QA_Agency_089');
  const dup = `${name.toLowerCase()} `;
  let said = '';
  let flaggedText = '';

  try {
    await test.step('1. Log in and open the QA Billing General company', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Agency Master = Yes');
      await createAgency(app, name);   // precondition: QA_Agency_1 exists
    });

    await test.step("2. Open Master > Inventory Master > Agency (the menu may be renamed 'Company' through Control Room; the list window is titled 'Agency List' / 'Company List')", async () => {
      await agencyList(app);
    });

    await test.step("3. Click 'Create' - the 'Create Agency' window opens", async () => {
      await agencyCreateForm(app);
    });

    await test.step("4. In 'Agency Name' type 'qa_agency_1 ' (lower case with a trailing space)", async () => {
      await app.click('#txtCName', { note: 'Agency Name' });
      for (const ch of dup) await app.press(ch === ' ' ? 'Space' : ch);
      await app.sleep(1);
    });

    await test.step('5. Press Tab to leave the field', async () => {
      const toasts = os.watchToasts(app);
      await app.press('Tab', { note: 'Tab' });
      await app.sleep(2);
      flaggedText = `${await toasts()} ${(await om.windowsText(app)).replace(/\s+/g, ' ')}`.trim();
    });

    await test.step('6. Look at the Agency Name field', async () => {
      const invalid = await app.page.locator('#txtCName').first().evaluate((e) => e.classList.contains('ng-invalid')).catch(() => false);
      // a message window may have to be closed first: then focus goes back to the box
      await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnYes"]', { optional: true, insideModal: true, ifText: 'uplicate', note: 'OK the message' });
      await app.sleep(1);
      const focused = await app.page.locator('#txtCName').first().evaluate((e) => e === document.activeElement).catch(() => false);
      await app.note(`After Tab: '${flaggedText}'; Agency Name ng-invalid = ${invalid}; focus on Agency Name = ${focused}`);
      await app.screenshot('TC_CMAS_089_flagged');
      halt(app);
      expect(invalid || /duplicate|already|exist/i.test(flaggedText), 'the field is flagged as duplicate').toBe(true);
      expect(focused, 'focus returns to the Agency Name field').toBe(true);
    });

    await test.step('7. Press F10 (or click Save)', async () => {
      said = await f10(app);
      await app.note(`F10: ${said}`);
      halt(app);
      expect(said, "save is refused: no 'Record Saved Successfully'").not.toMatch(/Saved Successfully/i);
      await os.home(app);
    });

    await test.step("8. Search 'qa_agency' in the Agency list", async () => {
      await agencyList(app);
      await searchAgency(app, name.toLowerCase());
      await app.screenshot('TC_CMAS_089_list');
      halt(app);
      expect(await agencyRows(app, name), 'only one QA_Agency_1 is in the list (letter case and spaces ignored)').toBe(1);
    });
  } finally {
    await app.cleanup(async () => {
      await deleteAgency(app, name);
      await deleteAgency(app, name.toLowerCase());   // a duplicate the app may have saved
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
