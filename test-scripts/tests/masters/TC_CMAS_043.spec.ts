// TC_CMAS_043: Delete a Purchase Type shows the generic confirmation and success text   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word). No old script.
// Company: QA GST Pharma Distribution (sheet). User: the QA login (Admin, all Master rights).
// Test data the script makes itself: an unused Purchase Type QA_PDel_043_<ddHHmmss> (the sheet's QA_Pur_Del), created via
// Master > Accounts Master > Purchase > F2 ('Create Purchase Master', #txtSaleType, default tax ledgers - masters/TC_CMAS_045,
// seen 18-Nov-2026); the case deletes it (clean-up deletes it if the case could not).
// Expected texts: KB ledger-and-account-masters.md#4-12 (purchasetype.component.ts: the generic 'Are you sure you want to
// delete the selected Record?', toast 'Purchase Type deleted successfully !'; soft delete isdelete = 1).
// Expected 4 ("Clicking No instead leaves the row") is checked first in step 6: Del -> No -> row still listed; then Del -> Yes.
// Destructive: creates and deletes one Purchase Type in the QA company.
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

const COMPANY = 'QA GST Pharma Distribution';

test("Delete a Purchase Type shows the generic confirmation and success text → unused Purchase Type → Del → 'Are you sure you want to delete the selected Record?' (No keeps the row) → Yes → 'Purchase Type deleted successfully !' → row gone",
  { tag: ['@TC_CMAS_043', '@p2', '@masters', '@purchase-type'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_043', createsData: true });
  const name = `QA_PDel_043_${os.freshName('x').slice(2)}`;
  let toasts: () => Promise<string> = async () => '';

  try {
    await test.step('1. Log in as an Admin user (all Master rights) and open the company QA GST Pharma Distribution', async () => {
      await app.useCompany(COMPANY);
      // precondition: an unused Purchase Type QA_Pur_Del
      await typeList(app, 'Purchase');
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Purchase Master');
      await app.sleep(1.5);
      await app.fill('#txtSaleType', name, { note: `Purchase Type ${name}` });
      await app.assertValue('#txtigsttypehead', 'IGST Input', { note: 'tax ledgers by default' });
      const said = await saveType(app);
      halt(app);
      expect(said, `precondition: Purchase Type ${name} is saved`).toMatch(/Record Saved Successfully/i);
    });

    await test.step("2. Open Master > Accounts Master > Purchase (the 'Purchase Master' list opens)", async () => {
      await typeList(app, 'Purchase');
    });

    await test.step('3. Type QA_Pur_Del in the search box so only that row is shown', async () => {
      await typeSearch(app, name);
      await app.assertVisible(`xpath=${typeRow(name)}`, { note: `${name} is listed` });
    });

    await test.step('4. Click the row QA_Pur_Del to select it', async () => {
      await app.click(`xpath=(${typeRow(name)})[1]`, { note: `Select ${name}` });
    });

    await test.step('5. Press Del (or click the Delete icon in the Action column)', async () => {
      await app.press('Delete', { note: 'Del' });
      await app.waitText('Are you sure you want to delete');
    });

    await test.step('6. Read the confirmation text, then click Yes', async () => {
      const q = (await oms.windowsText(app)).replace(/\s+/g, ' ').trim();
      await app.note(`Confirmation: ${q}`);
      halt(app);
      await app.screenshot('TC_CMAS_043_question');
      expect(q, "Confirmation text is the generic 'Are you sure you want to delete the selected Record?'").toMatch(/Are you sure you want to delete the selected Record\?/i);
      expect(q, "not the Sale-style '... Sale Type?' wording").not.toMatch(/Sale Type\s*\?/i);
      // Expected 4 first: clicking No instead leaves the row in the list
      await app.click('ngb-modal-window #btnNo >> visible=true', { insideModal: true, note: 'No' });
      await app.sleep(2);
      await typeSearch(app, name);
      halt(app);
      expect(await app.page.locator(`xpath=${typeRow(name)}`).count(), 'Clicking No leaves the row in the list').toBe(1);
      // then Del again and Yes
      await app.click(`xpath=(${typeRow(name)})[1]`, { note: `Select ${name}` });
      await app.press('Delete', { note: 'Del' });
      await app.waitText('Are you sure you want to delete');
      toasts = os.watchToasts(app);
      await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, note: 'Yes' });
      await app.sleep(3);
    });

    await test.step('7. Look at the toast message and at the list', async () => {
      halt(app);
      expect(await toasts(), "After Yes the toast 'Purchase Type deleted successfully !' is shown").toMatch(/Purchase Type deleted successfully\s*!/i);
      await typeSearch(app, name);
      halt(app);
      await app.screenshot('TC_CMAS_043');
      expect(await app.page.locator(`xpath=${typeRow(name)}`).count(), 'QA_Pur_Del is no longer in the Purchase Master list').toBe(0);
      await os.home(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      await deleteType(app, 'Purchase', name);
      await os.home(app);
    });
  }
});
