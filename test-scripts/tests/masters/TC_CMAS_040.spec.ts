// TC_CMAS_040: Sale Type with a short name that already exists is refused   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word). No old script.
// Company: the sheet's "QA Billing General (any trade works)" -> QA GST Billing General (os.COMPANY). Data sync is off in
// the QA companies.
// Test data the script makes itself (fresh per run): Sale Type QA_S040A_<ddHHmmss> with short name Q<HHmmss> (the sheet's
// QA_Sale_18 / QAS18) and the second type QA_S040B_<ddHHmmss> (the sheet's QA_Sale_19) with the same short name. Both
// are saved with the same proven recipe (TC_CMAS_039: Local / Central 'Sales', Taxable, IGST 18, default tax ledgers), so
// the short name is the only thing that can make the second save fail. Clean-up deletes whatever was saved.
// Server rule: SaleType.cs:511 (duplicate key shortName); the message text is UNVERIFIED - any duplicate wording is accepted.
// QUESTION: masters/TC_CMAS_039 (passed 19-Nov-2026) notes "the form has no separate short-name field"; the sheet's
// 'Short Name' field is asserted (found by its label), so the spec fails at the precondition if the field is not there.
// "Only one QAS18 in the list" is checked as: the first type (which holds the short name) is listed and the second is not.
// Destructive: creates Sale Types in the QA company; all are deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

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

test('Sale Type with a short name that already exists is refused → Sale Type A with short name S exists → F2 → Sale Type B, Short Name S, Sales ledgers, default tax ledgers → F10 → refused as duplicate short name → only one S in the list',
  { tag: ['@TC_CMAS_040', '@p2', '@masters', '@sale-type'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_040', createsData: true });
  const stamp = os.freshName('x').slice(2);   // ddHHmmss
  const first = `QA_S040A_${stamp}`;
  const second = `QA_S040B_${stamp}`;
  const short = `Q${stamp.slice(-6)}`;

  try {
    await test.step('1. Open Master > Accounts Master > Sale (the Sale Type list opens)', async () => {
      await app.useCompany(os.COMPANY);
      await createSaleType(app, first, short);   // precondition: Sale Type QA_Sale_18 with short name QAS18
      await typeList(app, 'Sale');
    });

    await test.step('2. Press F2', async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Sale Master');
      await app.sleep(1.5);
    });

    await test.step('3. Sales Type: QA_Sale_19; Short Name: QAS18', async () => {
      await typeNames(app, second, short);
    });

    await test.step('4. Local / Central Sales Ledger: Sales; tax ledgers as default', async () => {
      await typeLedgers(app);
    });

    await test.step('5. Press F10', async () => {
      const said = await saveType(app);
      halt(app);
      await app.screenshot('TC_CMAS_040');
      expect(said, 'Save refused').not.toMatch(/Record Saved Successfully/i);
      expect(said, 'refused as duplicate short name').toMatch(/already|exist|duplicate/i);
      await typeList(app, 'Sale');
      await typeSearch(app, 'QA_S040');
      halt(app);
      expect(await app.page.locator(`xpath=${typeRow(first)}`).count(), `the type with short name ${short} is listed`).toBe(1);
      expect(await app.page.locator(`xpath=${typeRow(second)}`).count(), `Only one ${short} in the list (the second type was not saved)`).toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await deleteType(app, 'Sale', second);
      await deleteType(app, 'Sale', first);
      await os.home(app);
    });
  }
});
