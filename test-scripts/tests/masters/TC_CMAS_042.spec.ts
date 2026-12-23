// TC_CMAS_042: Delete a Sale Type asks for confirmation and confirms deletion   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word). No old script.
// Company: the sheet's "QA Billing General (any trade works)" -> QA GST Billing General (os.COMPANY).
// Test data the script makes itself: an unused Sale Type QA_SDel_042_<ddHHmmss> (the sheet's QA_Sale_Del), saved with the
// proven recipe of TC_CMAS_039; the case deletes it (clean-up deletes it if the case could not).
// Expected texts: KB ledger-and-account-masters.md#4-12 (delete question global.ts:19304 ends with 'Sale Type?',
// 'Sale Type deleted successfully !' global.ts:19305); TC_CMAS_039 (live) saw the question start 'Are you sure you want to delete'.
// Destructive: creates and deletes one Sale Type in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as oms from '../../lib/outstandingMoreSteps';

// ------------------------------------------------------------------------------------------------ local steps: Sale / Purchase Type
// Live-verified by masters/TC_CMAS_039 (passed 19-Nov-2026, QA GST Chemist): side menu search 'Sale' -> 'Master /
// Accounts Master / Sale' -> 'Sale Master' list; F2 'Create Sale Master'; #txtSaleType; Local / Central 'Sales';
// Taxability label[for=Taxability1]; #txtigst 18 + Tab fills CGST / SGST 9.00; Save button -> 'Record Saved
// Successfully'; row delete icon Griddeletetbtn* -> 'Are you sure you want to delete' -> #btnYes.

const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
const typeRow = (n: string) => `//div[@role="row"][.//div[normalize-space()="${n}"]]`;
const LIST_SEARCH = 'xpath=(//input[not(ancestor::ngb-modal-window)][contains(@placeholder,"Search") or contains(@placeholder,"search") or @id="SearchBox"])[1]';
/** 'Short Name' input of the open Sale Master form (see the QUESTION at the top) */
const SHORT_NAME = 'xpath=(//*[starts-with(normalize-space(text()),"Short Name")]/following::input[1])[1]';

/** Dashboard -> side menu search -> 'Master / Accounts Master / <entry>' -> its list. */
async function typeList(app: App, entry: 'Sale' | 'Purchase'): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', entry, { insideModal: true, note: `Menu search: ${entry}` });
  await app.sleep(2);
  await app.click(`xpath=//p[normalize-space()="Master / Accounts Master / ${entry}"]`, { insideModal: true, note: `Master > Accounts Master > ${entry}` });
  await app.waitText(`${entry} Master`);
  await app.sleep(2);
}

/** Search the open list. */
async function typeSearch(app: App, text: string): Promise<void> {
  await app.fill(LIST_SEARCH, text, { note: `Search ${text}` });
  await app.sleep(2.5);
}

/** Rows of the open list whose text contains `text`. */
async function rowsWith(app: App, text: string): Promise<number> {
  return app.page.locator(`xpath=//div[@role="row"][not(ancestor::ngb-modal-window)][.//div[contains(normalize-space(),"${text}")]]`).count();
}

/** In the open Create Sale Master form: Sales Type and (when given) Short Name. */
async function typeNames(app: App, name: string, shortName?: string): Promise<void> {
  await app.click('#txtSaleType');
  await app.press('Control+a', { target: '#txtSaleType' });
  await app.fill('#txtSaleType', name, { note: `Sales Type ${name}` });
  if (shortName !== undefined) {
    await app.click(SHORT_NAME, { note: 'Short Name' });
    await app.press('Control+a', { target: SHORT_NAME });
    await app.fill(SHORT_NAME, shortName, { note: `Short Name ${shortName}` });
  }
}

/** Local / Central Sales Ledger 'Sales' (the defaults), Taxable, IGST 18 (CGST / SGST 9 follow): the TC_CMAS_039 recipe. */
async function typeLedgers(app: App): Promise<void> {
  await app.assertValue('#txtlocal', 'Sales', { note: 'Local Sales Ledger: Sales' });
  await app.assertValue('#txtcentral', 'Sales', { note: 'Central Sales Ledger: Sales' });
  await app.click('xpath=//label[@for="Taxability1"]', { note: 'Taxability: Taxable' });
  await app.click('#txtigst');
  await app.press('Control+a', { target: '#txtigst' });
  await app.press('1');
  await app.press('8');
  await app.press('Tab', { note: 'IGST 18' });
  await app.sleep(1);
}

/** F10 (the Save / Update button) of the open form; returns the toasts seen (waits up to 8 s for the first one). */
async function saveType(app: App, button: 'Save' | 'Update' = 'Save'): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.click(`xpath=//button[contains(normalize-space(.),"${button}")][not(ancestor::ngb-modal-window)]`, { note: `F10 ${button}` });
  for (let i = 0; i < 32 && !(await toasts()); i++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(800);
  return toasts();
}

/** Sale list -> F2 -> a Sale Type saved with the proven recipe (precondition data). */
async function createSaleType(app: App, name: string, shortName?: string): Promise<void> {
  await typeList(app, 'Sale');
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Sale Master');
  await app.sleep(1.5);
  await typeNames(app, name, shortName);
  await typeLedgers(app);
  const said = await saveType(app);
  halt(app);
  expect(said, `precondition: Sale Type ${name} is saved`).toMatch(/Record Saved Successfully/i);
}

/** Clean-up: delete every row of the type `name` from the open list type (row delete icon -> Yes). */
async function deleteType(app: App, entry: 'Sale' | 'Purchase', name: string): Promise<void> {
  await typeList(app, entry);
  await typeSearch(app, name);
  for (let i = 0; i < 3 && (await app.page.locator(`xpath=${typeRow(name)}`).count()); i++) {
    await app.click(`xpath=(${typeRow(name)})[1]`, { note: `Row ${name}` });
    await app.click(`xpath=(${typeRow(name)})[1]//button[starts-with(@id,"Griddeletetbtn")]`, { note: `Delete ${name}` });
    await app.waitText('Are you sure you want to delete');
    await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, note: 'Yes' });
    await app.sleep(3);
    await typeSearch(app, name);
  }
}

test("Delete a Sale Type asks for confirmation and confirms deletion → unused Sale Type → select → Del → question ends with 'Sale Type?' → Yes → 'Sale Type deleted successfully !' → row gone",
  { tag: ['@TC_CMAS_042', '@p2', '@masters', '@sale-type'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_042', createsData: true });
  const name = `QA_SDel_042_${os.freshName('x').slice(2)}`;
  let toasts: () => Promise<string> = async () => '';

  try {
    await test.step('1. Open Master > Accounts Master > Sale (the Sale Type list opens)', async () => {
      await app.useCompany(os.COMPANY);
      await createSaleType(app, name);   // precondition: unused Sale Type QA_Sale_Del
      await typeList(app, 'Sale');
    });

    await test.step('2. Select QA_Sale_Del', async () => {
      await typeSearch(app, name);
      await app.click(`xpath=(${typeRow(name)})[1]`, { note: `Select ${name}` });
    });

    await test.step('3. Press Del', async () => {
      await app.press('Delete', { note: 'Del' });
      await app.waitText('Are you sure you want to delete');
    });

    await test.step('4. Read the question', async () => {
      const q = (await oms.windowsText(app)).replace(/\s+/g, ' ').trim();
      await app.note(`Question: ${q}`);
      halt(app);
      await app.screenshot('TC_CMAS_042_question');
      expect(q, "Question ends with 'Sale Type?'").toMatch(/Sale Type\s*\?/i);
    });

    await test.step('5. Click Yes', async () => {
      toasts = os.watchToasts(app);
      await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, note: 'Yes' });
      await app.sleep(3);
      halt(app);
      expect(await toasts(), "'Sale Type deleted successfully !'").toMatch(/Sale Type deleted successfully\s*!/i);
    });

    await test.step('6. Search the list', async () => {
      await typeSearch(app, name);
      halt(app);
      await app.screenshot('TC_CMAS_042');
      expect(await app.page.locator(`xpath=${typeRow(name)}`).count(), 'Row gone').toBe(0);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await deleteType(app, 'Sale', name);
      await os.home(app);
    });
  }
});
