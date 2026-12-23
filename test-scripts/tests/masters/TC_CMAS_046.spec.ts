// TC_CMAS_046: F9 Clear empties the Sale Master form and Esc closes it without saving   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word). No old script.
// Company: QA GST Pharma Distribution (sheet). User: the QA login (Admin, Sale Master Create right).
// Test data: the name QA_SF9_<ddHHmmss> (the sheet's QA_Sale_F9: a fresh name, so "no Sale Type named QA_Sale_F9 exists"
// holds); nothing is saved (clean-up deletes it only if it was saved by mistake).
// Form: the TC_CMAS_039 recipe (passed 19-Nov-2026): IGST % is typed after Taxability 'Taxable' is chosen; the defaults
// of Sales Type, Taxability and IGST % are read before anything is typed, and F9 must bring each one back.
// QUESTION: the KB marks UNVERIFIED whether Esc on the Create Sale Master form asks 'Are you sure you want to close?';
// it is answered Yes when asked.
// Destructive: no (nothing saved).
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

const COMPANY = 'QA GST Pharma Distribution';

test("F9 Clear empties the Sale Master form and Esc closes it without saving → F2 → Sales Type QA_Sale_F9, IGST 18 → F9: fields back to their defaults, form open → type again → Esc → back on the Sale Master list → QA_Sale_F9 not listed",
  { tag: ['@TC_CMAS_046', '@p3', '@masters', '@sale-type', '@keyboard'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_046', createsData: false });
  const name = `QA_SF9_${os.freshName('x').slice(2)}`;
  let defaults: FormState = { name: '', igst: '', taxability: '' };

  try {
    await test.step('1. Log in as an Admin user (all Master rights) and open the company QA GST Pharma Distribution', async () => {
      await app.useCompany(COMPANY);
    });

    await test.step("2. Open Master > Accounts Master > Sale (the 'Sale Master' list opens)", async () => {
      await typeList(app, 'Sale');
    });

    await test.step("3. Press F2 (heading 'Create Sale Master' opens)", async () => {
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Sale Master');
      await app.sleep(1.5);
      defaults = await formState(app);
      await app.note(`Defaults: ${JSON.stringify(defaults)}`);
    });

    await test.step('4. In Sales Type type QA_Sale_F9 and change IGST % to 18', async () => {
      await app.fill('#txtSaleType', name, { note: `Sales Type ${name}` });
      await app.click('xpath=//label[@for="Taxability1"]', { note: 'Taxability: Taxable (IGST % is typed there, as TC_CMAS_039)' });
      await app.click('#txtigst');
      await app.press('Control+a', { target: '#txtigst' });
      await app.press('1');
      await app.press('8');
      await app.press('Tab', { note: 'IGST 18' });
      await app.sleep(1);
      const typed = await formState(app);
      halt(app);
      expect(typed.name, 'Sales Type typed').toBe(name);
      expect(os.num(typed.igst), 'IGST % changed to 18').toBe(18);
    });

    await test.step('5. Press F9 (Clear)', async () => {
      await app.press('F9', { note: 'F9 Clear' });
      await app.sleep(2);
    });

    await test.step('6. Look at Sales Type and IGST %', async () => {
      const now = await formState(app);
      await app.note(`After F9: ${JSON.stringify(now)}`);
      halt(app);
      await app.screenshot('TC_CMAS_046_f9');
      expect(now.name, 'After F9 the Sales Type field is empty').toBe('');
      expect(now.igst, 'IGST % returns to its default').toBe(defaults.igst);
      expect(now.taxability, 'Taxability returns to its default').toBe(defaults.taxability);
      await app.assertVisible('xpath=//*[normalize-space(text())="Create Sale Master"]', { note: 'the form stays open' });
    });

    await test.step('7. Type QA_Sale_F9 in Sales Type again', async () => {
      await app.fill('#txtSaleType', name, { note: `Sales Type ${name}` });
    });

    await test.step("8. Press Esc (Close); if asked 'Are you sure you want to close?' click Yes", async () => {
      await app.press('Escape', { note: 'Esc (Close)' });
      await app.sleep(1.5);
      await app.click('ngb-modal-window #btnYes >> visible=true', { optional: true, insideModal: true, ifText: 'Are you sure you want to close', note: 'Yes (when asked)' });
      await app.sleep(2);
      halt(app);
      expect(await os.seen(app, 'Create Sale Master'), 'Esc closes the Create Sale Master form').toBe(false);
      await app.assertVisible(LIST_SEARCH, { note: 'and returns to the Sale Master list' });
    });

    await test.step('9. In the Sale Master list type QA_Sale_F9 in the search box', async () => {
      await typeSearch(app, name);
      halt(app);
      await app.screenshot('TC_CMAS_046');
      expect(await app.page.locator(`xpath=${typeRow(name)}`).count(), 'No row QA_Sale_F9 is found in the list (nothing saved)').toBe(0);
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

type FormState = { name: string; igst: string; taxability: string };

/** Sales Type, IGST % and the chosen Taxability radio of the open Create Sale Master form. */
async function formState(app: App): Promise<FormState> {
  return app.page.evaluate(() => {
    const v = (id: string) => ((document.getElementById(id) as HTMLInputElement | null)?.value || '').trim();
    const radio = [...document.querySelectorAll('input[type=radio][id^="Taxability"]')].find((r) => (r as HTMLInputElement).checked);
    return { name: v('txtSaleType'), igst: v('txtigst'), taxability: radio ? radio.id : '' };
  }).catch(() => ({ name: '?', igst: '?', taxability: '?' }));
}
