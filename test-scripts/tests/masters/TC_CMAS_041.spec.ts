// TC_CMAS_041: Editing a Sale Type to an existing short name is not caught   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word). No old script.
// Company: the sheet's "QA Billing General (any trade works)" -> QA GST Billing General (os.COMPANY).
// Test data the script makes itself (fresh per run): Sale Types QA_S041A_<ddHHmmss> with short name A<HHmmss> and
// QA_S041B_<ddHHmmss> with short name B<HHmmss> (the sheet's QA_Sale_A / QASA and QA_Sale_B / QASB), saved with the proven
// recipe of TC_CMAS_039; both deleted at the end.
// Expected (sheet): "refused as duplicate"; "if it saves (KB prediction, SaleType.cs:537) log a defect" - the refusal is
// asserted, so a save makes the test fail (that failure is the defect). Message text UNVERIFIED: any duplicate wording.
// "Search the list for QASA" is proven by reopening QA_Sale_B: its short name must still be its own.
// QUESTION: masters/TC_CMAS_039 (passed 19-Nov-2026) notes "the form has no separate short-name field"; the sheet's
// 'Short Name' field is asserted (found by its label), so the spec fails at the precondition if the field is not there.
// Destructive: creates two Sale Types in the QA company; both are deleted at the end.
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

test('Editing a Sale Type to an existing short name is not caught → Sale Types A (short A) and B (short B) → B: F3 → Short Name = A → Update → expected refused as duplicate; B keeps its own short name',
  { tag: ['@TC_CMAS_041', '@p2', '@masters', '@sale-type'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_041', createsData: true });
  const stamp = os.freshName('x').slice(2);   // ddHHmmss
  const typeA = `QA_S041A_${stamp}`;
  const typeB = `QA_S041B_${stamp}`;
  const shortA = `A${stamp.slice(-6)}`;
  const shortB = `B${stamp.slice(-6)}`;

  try {
    await test.step('1. Open Master > Accounts Master > Sale (the Sale Type list opens)', async () => {
      await app.useCompany(os.COMPANY);
      await createSaleType(app, typeA, shortA);   // precondition: QA_Sale_A (QASA)
      await createSaleType(app, typeB, shortB);   // precondition: QA_Sale_B (QASB)
      await typeList(app, 'Sale');
    });

    await test.step('2. Select QA_Sale_B; press F3', async () => {
      await openType(app, typeB);
    });

    await test.step('3. Change Short Name to QASA', async () => {
      await app.click(SHORT_NAME, { note: 'Short Name' });
      await app.press('Control+a', { target: SHORT_NAME });
      await app.fill(SHORT_NAME, shortA, { note: `Short Name ${shortA}` });
    });

    await test.step('4. Click Update (F10)', async () => {
      const said = await saveType(app, 'Update');
      halt(app);
      await app.screenshot('TC_CMAS_041');
      expect(said, 'Expected: refused as duplicate (no update)').not.toMatch(/Updated Successfully/i);
      expect(said, 'Expected: refused as duplicate').toMatch(/already|exist|duplicate/i);
    });

    await test.step('5. Search the list for QASA', async () => {
      await typeList(app, 'Sale');
      await openType(app, typeB);
      const kept = ((await app.page.locator(SHORT_NAME).first().inputValue().catch(() => '')) || '').trim();
      halt(app);
      expect(kept, `${shortA} stays only on ${typeA}: ${typeB} keeps its short name ${shortB}`).toBe(shortB);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await deleteType(app, 'Sale', typeB);
      await deleteType(app, 'Sale', typeA);
      await os.home(app);
    });
  }
});

/** In the open Sale list: search the type, click its row, F3: the form is open on it. */
async function openType(app: App, name: string): Promise<void> {
  await typeSearch(app, name);
  await app.click(`xpath=(${typeRow(name)})[1]`, { note: `Select ${name}` });
  await app.press('F3', { note: 'F3 (edit)' });
  await app.sleep(2.5);
  await app.assertValue('#txtSaleType', name, { note: `the form is open on ${name}` });
}
