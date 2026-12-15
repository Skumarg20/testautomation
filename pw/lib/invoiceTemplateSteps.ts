/**
 * Steps shared by the Invoice Template specs FE_IT_* (Downloads/TestCases (3).xlsx, sheet "Invoice Template", 14-Dec-2026).
 *
 * Written WITHOUT a live run (the MargBooks login was busy). What is reused, and was read on the live screen before
 * (lib/invoiceDesign.ts, FE_ID_016-018, 11-Dec-2026):
 *  - Utilities & Tools > Invoice Template = /print-template ('Template Customize'); a document type on the left
 *    (text 'Sale Bill') opens 'Template Customize - Sale Bill'; cards .card.print-thumb in the 'Predefined Template' and
 *    'Custom Template' areas, name in .card-footer, pencil a[title="Customise"], button 'Set as Default',
 *    custom-only button[title="Delete"]; the default card carries a .checkmark;
 *  - the editor (modal): Title Text input[name="myTitle"], name input[formcontrolname="name"], tick #savetemplate
 *    ('Save as Template' - in code this IS the isDefault flag, templateStudio.component.html:966-973), Save, toast
 *    'Template Saved Successfully';
 *  - the Print window after a save: select#format, button[title="Preview"], #btn-Close; Sale Bill list print #btn-Print.
 * Everything else is marked `TODO live:` where it is used.
 *
 * Put-back helpers (default template, ledger Invoice Format) are raw Playwright in try/catch, so they also run in a
 * spec's `finally` after a failed step (the FE_ID_003/013 pattern) and never throw.
 */
import { expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import type { App } from './app';
import * as id from './invoiceDesign';
import * as os from './outstandingSteps';
import { settings } from './config';

export const COMPANY = 'QA GST Chemist';
export const PARTY = 'QA_Party_Debtor';
export const ITEM = 'QA_Item_GST12';
const M = 'ngb-modal-window';

/** A name no other run uses: <prefix>_<ddHHmmss> (os.freshName). */
export const runName = (prefix: string) => os.freshName(prefix);

export type Area = 'predef' | 'custom';
const areaSel = (a: Area) => (a === 'custom' ? id.CUSTOM_AREA : id.PREDEF_AREA);
const nameRe = (name: string) => new RegExp(`^\\s*${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'i');

// ------------------------------------------------------------------ Template Customize screen

/** Utilities & Tools > Invoice Template > <document type> ('Template Customize - <docType>'). */
export async function openTemplates(app: App, docType = 'Sale Bill'): Promise<void> {
  await app.goto('/print-template');
  await app.waitText('Template Customize');
  await app.sleep(2);
  // TODO live: document type labels other than 'Sale Bill' (Sale Challan, Receipt, Material Issue ...) not read on screen yet
  await app.click(`xpath=(//*[normalize-space(text())="${docType}"])[1]`, { note: `Document type ${docType}` });
  await app.waitText(`Template Customize - ${docType}`);
  await app.sleep(4);
}

/** 'Show More' under Predefined Template (only when it is offered). Returns true when it was clicked. */
export async function showMore(app: App): Promise<boolean> {
  // TODO live: 'Show More' is a link/button of TemplateListingComponent (showMorePredefineTemplate); exact element not read
  const b = app.page.getByText(/^\s*Show More\s*$/i).first();
  if (!(await b.isVisible().catch(() => false))) return false;
  await b.click();
  await app.sleep(2);
  return true;
}

export function card(page: Page, area: Area, name: string | RegExp): Locator {
  return page.locator(areaSel(area)).locator('.card.print-thumb').filter({ has: page.locator('.card-footer', { hasText: typeof name === 'string' ? nameRe(name) : name }) });
}

export async function names(page: Page, area: Area): Promise<string[]> {
  return (await page.locator(areaSel(area)).locator('.card.print-thumb .card-footer').allInnerTexts()).map((s) => s.trim()).filter(Boolean);
}

/** The card marked default (.checkmark), in either area; null when none is marked. */
export async function defaultCard(page: Page): Promise<{ area: Area; name: string } | null> {
  for (const area of ['custom', 'predef'] as Area[]) {
    const c = page.locator(areaSel(area)).locator('.card.print-thumb').filter({ has: page.locator('.checkmark') }).first();
    if (await c.count()) return { area, name: (await c.locator('.card-footer').innerText()).trim() };
  }
  return null;
}

/** 'Set as Default' on a card (confirmation answered Yes when asked). */
export async function setAsDefault(app: App, area: Area, name: string): Promise<void> {
  const c = card(app.page, area, name).first();
  await c.hover().catch(() => undefined);
  await app.sleep(0.8);
  await c.getByRole('button', { name: /Set as\s+Default/i }).click();
  await app.click(`${M} #btnYes`, { optional: true, insideModal: true, note: 'Set as Default: Yes (when asked)' });
  await app.sleep(4);
  await app.note(`Set as Default on ${area === 'custom' ? 'custom' : 'predefined'} '${name}'`);
}

/** Ctrl+F5 (careportal: a format change applies after a reload). */
export async function ctrlF5(app: App): Promise<void> {
  await app.reload();
  await app.sleep(3);
}

/**
 * Put back the default template of a document type (raw Playwright: runs after a failure too, never throws).
 * `was` is what defaultCard() read before the test; a custom card is set again as itself, a predefined one again
 * through Show More. Junk custom copies named `junk` (made by Set as Default on a predefined card) are deleted when they
 * are not the default.
 */
export async function putBackDefault(page: Page, docType: string, was: { area: Area; name: string } | null, junk: string[] = []): Promise<void> {
  if (!was) {
    console.log(`  [put back] ${docType}: no default was marked before the test - nothing to put back (check by hand)`);
    return;
  }
  try {
    for (let i = 0; i < 3; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(600); }
    await page.locator('#btnYes').click({ timeout: 1000 }).catch(() => undefined);
    await page.goto(`${settings.BASE_URL}/print-template`, { waitUntil: 'domcontentloaded' });
    await page.locator(`xpath=(//*[normalize-space(text())="${docType}"])[1]`).click({ timeout: 30000 });
    await page.waitForTimeout(4000);
    if (was.area === 'predef') await page.getByText(/^\s*Show More\s*$/i).first().click({ timeout: 3000 }).catch(() => undefined);
    await page.waitForTimeout(1500);
    const c = card(page, was.area, was.name).first();
    await c.hover().catch(() => undefined);
    await c.getByRole('button', { name: /Set as\s+Default/i }).click({ timeout: 15000 });
    await page.locator(`${M} #btnYes`).click({ timeout: 3000 }).catch(() => undefined);
    await page.waitForTimeout(3000);
    console.log(`  [put back] ${docType} default = ${was.name}`);
    for (const n of junk) {
      for (let k = 0; k < 4; k++) {
        const j = card(page, 'custom', n).filter({ hasNot: page.locator('.checkmark') }).first();
        if (!(await j.count())) break;
        await j.hover().catch(() => undefined);
        await j.locator('button[title="Delete"]').click({ force: true, timeout: 5000 });
        await page.locator(`${M} #btnYes`).last().click({ timeout: 5000 });
        await page.waitForTimeout(3500);
        console.log(`  [put back] deleted junk custom copy '${n}'`);
      }
    }
  } catch (e) {
    console.log(`  [put back] FAILED: set '${was.name}' as the ${docType} default by hand (Invoice Template > ${docType}). ${String(e).slice(0, 160)}`);
  }
}

/** Delete every custom card with this name (a RegExp matches the card name): raw Playwright, never throws. */
export async function dropCustom(page: Page, docType: string, name: string | RegExp): Promise<void> {
  try {
    for (let i = 0; i < 3; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
    await page.goto(`${settings.BASE_URL}/print-template`, { waitUntil: 'domcontentloaded' });
    await page.locator(`xpath=(//*[normalize-space(text())="${docType}"])[1]`).click({ timeout: 30000 });
    await page.waitForTimeout(4000);
    for (let k = 0; k < 4; k++) {
      const j = card(page, 'custom', name).first();
      if (!(await j.count())) break;
      await j.hover().catch(() => undefined);
      await j.locator('button[title="Delete"]').click({ force: true, timeout: 5000 });
      await page.locator(`${M} #btnYes`).last().click({ timeout: 5000 });
      await page.waitForTimeout(3500);
      console.log(`  [clean-up] deleted custom template '${String(name)}' (${docType})`);
    }
  } catch (e) {
    console.log(`  [clean-up] FAILED to delete custom template '${String(name)}' (${docType}) - delete it by hand. ${String(e).slice(0, 160)}`);
  }
}

// ------------------------------------------------------------------ editor (Customise)

export const TITLE = `${M} input[name="myTitle"]`;
export const NAME_BOX = `${M} input[formcontrolname="name"]`;

/** Pencil (Customise) on a card; the editor is open when it returns. */
export async function customise(app: App, area: Area, name: string): Promise<void> {
  const c = card(app.page, area, name).first();
  await c.hover().catch(() => undefined);
  await c.locator('a[title="Customise"]').click();
  await id.waitEditor(app);
}

/** Title Text = text (typed as FE_ID_016 does). */
export async function setTitle(app: App, text: string): Promise<void> {
  const t = app.page.locator(TITLE);
  await t.click();
  await t.press('Control+a');
  await t.pressSequentially(text, { delay: 60 });
  await t.press('Tab');
  await app.sleep(1);
}

/** Name + Save, then waits for 'Template Saved Successfully' and the editor to close. */
export async function saveAs(app: App, name: string): Promise<void> {
  await id.saveTemplateAs(app, name);
  await app.waitText('Template Saved Successfully');
  await expect(app.page.locator(TITLE), 'the editor closes after Save').toBeHidden({ timeout: 30000 });
  await app.sleep(3);
}

/** Set-up: a custom copy `name` of the predefined `source` with Title Text `title` (made when missing). */
export async function ensureCopy(app: App, source: string, name: string, title: string): Promise<void> {
  if ((await names(app.page, 'custom')).some((n) => nameRe(name).test(n))) return;
  if (!(await card(app.page, 'predef', source).count())) await showMore(app);
  await customise(app, 'predef', source);
  await setTitle(app, title);
  await saveAs(app, name);
}

/** Messages (toasts, alerts) the app shows from now on; call the result to read them. */
export const watchMessages = (app: App) => os.watchToasts(app);

// ------------------------------------------------------------------ sale bill + Print window

/**
 * QA GST Chemist: save one sale bill (lib/invoiceDesign.saveSaleBill: party, Sample Patient, 1 x QA_Item_GST12, F10,
 * Mode Of Payment SAVE) and wait for the Print window.
 */
export async function chemistBill(app: App, party = PARTY, opts: { qty?: string } = {}): Promise<void> {
  await id.saveSaleBill(app, party, undefined, opts);
  await app.waitText('Select Format');
  await app.sleep(2);
}

/**
 * QA GST Chemist: a sale document opened with `key` (Alt+N bill, Alt+C challan), with an optional series choice, saved to
 * the Print window. The party / patient / item steps are the ones of invoiceDesign.saveSaleBill (TC_038), shortened.
 * TODO live: the series control (Multi Series = Yes) and the challan screen's own windows were not read on screen.
 */
export async function chemistDoc(app: App, opts: { key?: string; party?: string; series?: string; qty?: string } = {}): Promise<void> {
  const party = opts.party ?? PARTY;
  await app.goto('/dashboard');
  await app.sleep(2);
  await app.ensureSetting('M.R Required In Sale? = No');
  await app.press(opts.key ?? 'Alt+n', { note: `New document (${opts.key ?? 'Alt+N'})` });
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.fill('input#SearchBox >> visible=true', party, { insideModal: true, note: `Search ${party}` });
  await app.sleep(2.5);
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${party}"]`, { insideModal: true, note: `Pick ${party}` });
  await app.press('Enter');
  await app.sleep(3);
  if (opts.series) {
    // TODO live: series drop-down of the bill header (MultiSeries); label of the series option
    await app.select('xpath=(//select[contains(translate(@formcontrolname,"SERIES","series"),"series")])[1]', opts.series, { note: `Series ${opts.series}` });
    await app.sleep(1.5);
  }
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Item"]]//*[normalize-space()="×"]', { optional: true, insideModal: true });
  await app.click('[formcontrolname="PatientName"]', { optional: true });
  await app.press('Space', { optional: true, note: 'Open the patient list' });
  await app.clickText('Sample Patient', { insideModal: true, optional: true });
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', party);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', ITEM, { insideModal: true });
  await app.sleep(2);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  await app.sleep(1);
  await app.press('Enter', { note: 'Take the batch' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  await app.fill('#txt-unitToEnteredValue-0', opts.qty ?? '1');
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(1.2);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true, note: 'Loss alert (below cost): Yes' });
  await toPrintWindow(app);
}

/** F10 until the Print window ('Select Format') is open: Mode Of Payment / collect window SAVE, a loss alert Yes. */
export async function toPrintWindow(app: App): Promise<void> {
  const page = app.page;
  for (let i = 0; i < 6; i++) {
    if (await page.locator(`${M} select#format`).isVisible().catch(() => false)) break;
    const txt = (await page.locator(`${M}:visible`).allInnerTexts().catch(() => [])).join(' ');
    if (/Mode Of Payment|total amount you need to collect/i.test(txt)) {
      await app.click(`xpath=//ngb-modal-window//button[normalize-space()="SAVE" or normalize-space()="Save"]`, { insideModal: true, optional: true, note: 'Mode Of Payment: SAVE' });
    } else if (/loss/i.test(txt)) {
      await app.click(`${M} #btnYes`, { insideModal: true, optional: true, note: 'Loss alert: Yes' });
    } else {
      await app.press('F10', { note: 'F10 Save' });
    }
    await app.sleep(2.5);
  }
  await app.waitText('Select Format');
  await app.sleep(2);
}

/**
 * QA GST Billing General (and other General trades): a NEW debtor per run, QA_Item_Exempt for `amount` (the
 * live-verified steps of lib/outstandingSteps), then F10 to the Print window. Returns the party name.
 */
export async function billingBill(app: App, amount = 1000, partyPrefix = 'QA_Party_IT'): Promise<string> {
  const party = runName(partyPrefix);
  await os.newSaleBill(app);
  await os.createParty(app, party);
  await app.assertValue('[formcontrolname="ledgerName"]', party, { note: `Party is ${party}` });
  await os.itemLine(app, amount);
  await toPrintWindow(app);
  return party;
}

/**
 * QA GST Grocery / QA Grocery: QA_Party_Debtor, item lines (default 1 x QA_Item_GST12 at M.R.P), optional bill discount %,
 * saved to the Print window (the steps of tests/sales/TC_GRBI_086, one line after the other). Returns the Invoice Value
 * shown before the save. A line's `rate` is typed over the offered rate. TODO live: lines after the first (row i ids).
 */
export async function groceryBill(app: App, opts: { qty?: number; billDiscount?: number; item?: string; lines?: { item: string; qty: number; rate?: number }[] } = {}): Promise<number> {
  const lines = opts.lines ?? [{ item: opts.item ?? ITEM, qty: opts.qty ?? 1 }];
  await app.press('Alt+H');
  await app.click(`${M} #btnYes`, { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+N', { note: 'New Sale Bill (Alt+N)' });
  await app.waitText('Select Party');
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${PARTY}"]`, { insideModal: true, note: `Pick ${PARTY}` });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', PARTY);
  await app.sleep(4);
  for (const [i, ln] of lines.entries()) {
    for (const ch of ln.item) await app.press(ch === ' ' ? 'Space' : ch, { note: `Line ${i + 1}: type ${ln.item}` });
    await app.sleep(1.5);
    await app.assertVisible(`xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="${ln.item}"]`);
    await app.press('Enter', { note: `Take ${ln.item}` });
    await app.waitText('Closing Qty.');
    await app.sleep(2);
    await app.press('Enter', { note: 'Take the M.R.P lot' });
    await app.sleep(2);
    await app.press('Control+A', { target: `#txt-quantity-${i}` });
    await app.fill(`#txt-quantity-${i}`, String(ln.qty), { note: `Qty ${ln.qty}` });
    await app.press('Enter', { target: `#txt-quantity-${i}` });
    await app.sleep(1);
    if (ln.rate !== undefined) {
      await app.press('Control+A', { target: `#txt-salePurchaseRate-${i}` });
      await app.fill(`#txt-salePurchaseRate-${i}`, String(ln.rate), { note: `Rate ${ln.rate}` });
      await app.press('Enter', { target: `#txt-salePurchaseRate-${i}` });
    } else {
      await app.press('Enter', { note: 'Rate: next line' });
    }
    await app.sleep(1.5);
  }
  if (opts.billDiscount) {
    const bd = 'xpath=//label[normalize-space()="Bill Discount"]/following::input[1]';
    await app.click(bd);
    await app.press('Control+a', { target: bd });
    for (const ch of String(opts.billDiscount)) await app.press(ch, { target: bd });
    await app.press('Tab');
    await app.sleep(2);
    await app.click(`xpath=//div[@row-index="${lines.length}"]//div[@col-id="itemLinkID"]`, { note: 'Back to the grid' });
    await app.sleep(1);
  }
  const value = await invoiceValue(app);
  await toPrintWindow(app);
  return value;
}

/** 'Invoice Value : 215.99' of the open bill. */
export async function invoiceValue(app: App): Promise<number> {
  const t = await app.page.locator('div.bill-value-text').first().innerText().catch(() => '');
  const v = os.num(t.replace(/^[^:]*:/, ''));
  await app.note(`Invoice Value on screen: ${t.trim()}`);
  return v;
}

/** The format shown in Select Format right now. */
export async function selectedFormat(page: Page): Promise<string> {
  const sel = page.locator(`${M} select#format`).last();
  await sel.waitFor({ state: 'visible', timeout: 30000 });
  return ((await sel.evaluate((e) => (e as HTMLSelectElement).selectedOptions[0]?.text ?? '')) || '').trim();
}

/** Close the Print window (Esc / Close, never Print) and leave the bill for the Dashboard. */
export async function leavePrint(app: App): Promise<void> {
  await id.closePrint(app);
  await id.leaveSaleBill(app);
}

/** Text of the preview of the format selected now (Preview button; PDF text read by id.previewText). */
export async function previewSelected(app: App): Promise<string> {
  await app.page.locator(`${M} button[title="Preview"], ${M} button[id^="preview"]`).first().click();
  await app.sleep(10);
  return id.previewText(app.page);
}

/** words/numbers of a preview, for comparing two prints of the same bill */
export const flat = (s: string) => s.replace(/\s+/g, ' ').trim();

// ------------------------------------------------------------------ Sale Bill list

export interface ListBill { no: string; text: string; amount: number }

/** Sale Bill list (Alt+M): the newest row of `party` (or the first row). TODO live: the list is newest first. */
export async function latestBill(app: App, party?: string): Promise<ListBill> {
  await id.leaveSaleBill(app);
  await app.press('Alt+m', { note: 'Sale Bill list (Alt+M)' });
  await app.waitText('Bill No.');
  await app.sleep(4);
  const rows = app.page.locator('div[role="row"][row-index]').filter({ has: app.page.locator('[col-id="entryNo"]') });
  const row = (party ? rows.filter({ hasText: party }) : rows).first();
  await expect(row, `a bill${party ? ` of ${party}` : ''} in the Sale Bill list`).toBeVisible({ timeout: 20000 });
  const no = (await row.locator('[col-id="entryNo"]').innerText()).trim();
  const text = flat(await row.innerText());
  const amounts = text.match(/\d[\d,]*\.\d{2}/g) ?? [];
  const amount = os.num(amounts[amounts.length - 1]);
  await app.note(`Sale Bill list: bill ${no}: ${text}`);
  return { no, text, amount };
}

/** In the open Sale Bill list: select the bill row and Print (P) -> the Print window. */
export async function printFromList(app: App, no: string): Promise<void> {
  await app.click(`xpath=(//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="${no}"]])[1]//div[@col-id="entryNo"]`, { note: `Select bill ${no}` });
  await app.sleep(1.5);
  // FE_ID_013 prints from the list with #btn-Print; the sheet says 'press P / Print'
  await app.click('#btn-Print', { optional: true, note: 'Print (#btn-Print)' });
  if (!(await app.page.locator(`${M} select#format`).isVisible().catch(() => false))) await app.press('p', { optional: true, note: 'P Print' });
  await app.waitText('Select Format');
  await app.sleep(3);
}

// ------------------------------------------------------------------ ledger Invoice Format (Others sub window)

/**
 * Ledger master > <party> > Others (sub window) > Invoice Format: 'Select' + the template `format` (or 'Default').
 * Code: sub.window.other.ts form controls InvoiceFormat1 (lookup 1068: 1 = default, 2 = 'Select'), InvoiceFormat2
 * (1 = template, 2 = designer), templateLinkId (the format). TODO live: how Others is opened and the control ids.
 */
export async function setPartyFormat(app: App, party: string, format: string | null, create = false): Promise<void> {
  if (create) {
    await app.openScreen('party_create');
    await app.sleep(3);
    await app.fill('#txtlegername', party, { note: `Party Name ${party}` });
    await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
    await app.click('#ddlstation');
    await app.fill('#ddlstation', 'Oth');
    await app.sleep(2);
    await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { note: 'Station Others' });
    await app.fill('#txtMobile', `9${String(Date.now()).slice(-9)}`, { note: 'Mobile' });
  } else {
    await app.openScreen('party');
    await app.sleep(3);
    await app.fill('input#SearchBox >> visible=true', party, { note: `Search ${party}` });
    await app.sleep(2.5);
    await app.click(`xpath=(//div[@role="row"]//div[@col-id][normalize-space()="${party}"])[1]`, { note: `Ledger ${party}` });
    await app.press('Enter', { note: 'Open the ledger' });
    await app.sleep(4);
    await app.click('role=button:F3 Modify', { optional: true, note: 'F3 Modify' });
    await app.sleep(2);
  }
  // TODO live: the 'Others' sub window button of the ledger form
  await app.click('xpath=//*[self::button or self::a][contains(normalize-space(.),"Others")][not(ancestor::ngb-modal-window)]', { note: 'Others (sub window)' });
  await app.sleep(2);
  const f1 = `${M} [formcontrolname="InvoiceFormat1"]`;
  if (format === null) {
    await app.select(f1, 'Default', { insideModal: true, note: 'Invoice Format: Default' }); // TODO live: option label of value 1
  } else {
    await app.select(f1, 'Select', { insideModal: true, note: 'Invoice Format: Select' });
    await app.select(`${M} [formcontrolname="InvoiceFormat2"]`, 'Invoice Template', { insideModal: true, optional: true, note: 'Template (not designer)' }); // TODO live: label
    await app.sleep(1);
    await app.select(`${M} [formcontrolname="templateLinkId"]`, format, { insideModal: true, note: `Invoice Format ${format}` });
  }
  await app.sleep(1);
  await app.click(`xpath=//ngb-modal-window//button[contains(normalize-space(.),"Save") or contains(normalize-space(.),"Ok") or contains(normalize-space(.),"OK")]`, { insideModal: true, note: 'Close Others (Save/OK)' });
  await app.sleep(1.5);
  await app.press('F10', { note: 'Save the ledger' });
  await app.waitText('Successfully');
  await app.sleep(2);
  await app.goto('/dashboard');
}

/** The ledger's Invoice Format shown in Others (templateLinkId). TODO live: as setPartyFormat. */
export async function readPartyFormat(app: App, party: string): Promise<string> {
  await app.openScreen('party');
  await app.sleep(3);
  await app.fill('input#SearchBox >> visible=true', party, { note: `Search ${party}` });
  await app.sleep(2.5);
  await app.click(`xpath=(//div[@role="row"]//div[@col-id][normalize-space()="${party}"])[1]`, { note: `Ledger ${party}` });
  await app.press('Enter', { note: 'Open the ledger' });
  await app.sleep(4);
  await app.click('xpath=//*[self::button or self::a][contains(normalize-space(.),"Others")][not(ancestor::ngb-modal-window)]', { note: 'Others (sub window)' });
  await app.sleep(2);
  const sel = app.page.locator(`${M} [formcontrolname="templateLinkId"]`).last();
  const v = ((await sel.evaluate((e) => (e as HTMLSelectElement).selectedOptions?.[0]?.text ?? (e as HTMLInputElement).value ?? '').catch(() => '')) || '').trim();
  await app.note(`Ledger ${party} > Others > Invoice Format = '${v}'`);
  await app.press('Escape');
  await app.sleep(1);
  await app.goto('/dashboard');
  return v;
}

/** Put the ledger's format back (raw: errors are logged only). */
export async function putBackPartyFormat(app: App, party: string, format: string | null): Promise<void> {
  try {
    await setPartyFormat(app, party, format);
  } catch (e) {
    console.log(`  [put back] FAILED: set ledger ${party} > Others > Invoice Format back to ${format ?? 'Default'} by hand. ${String(e).slice(0, 160)}`);
  }
}

// ------------------------------------------------------------------ Invoice Format engine (old CR 4102 / Manage Invoice Layout)

/**
 * Which engine the Sale Bill prints with. The old Control Room row 'Invoice Format' (CR 4102) was not on the screen
 * any more on 11-Dec-2026 (lib/invoiceDesign.ts): it is read when present, else Manage Invoice Layout > Sale > Bill
 * (Invoice Template / Invoice Designer tick). Returns 'Invoice Template' | 'Invoice Design'.
 */
export async function invoiceEngine(app: App): Promise<string> {
  const cr = await import('./controlRoom');
  try {
    const r = await cr.readSetting(app.page, 'Invoice Format');
    await app.note(`Control Room 'Invoice Format' = ${r.value}`);
    return String(r.value).trim();
  } catch (e) {
    await app.note(`Control Room 'Invoice Format' not found (${String(e).slice(0, 80)}): reading Manage Invoice Layout > Sale > Bill`);
  }
  const row = await id.billLayout(app, 'Bill');
  await app.note(`Manage Invoice Layout Sale > Bill: Invoice Template ${row.template}, Invoice Designer ${row.designer}, Format '${row.format}'`);
  return row.designer ? 'Invoice Design' : row.template ? 'Invoice Template' : '';
}

// ------------------------------------------------------------------ preview PDF: page size, pictures

/**
 * The PDF the open Preview shows (blob frames/embeds, as id.previewText): page size in inches of page 1, page count and
 * the number of pictures, read with pypdf. null when no PDF was found.
 */
export async function previewPdfInfo(page: Page): Promise<{ widthIn: number; heightIn: number; pages: number; images: number } | null> {
  const { execFileSync } = await import('node:child_process');
  const fs = await import('node:fs');
  const nodeOs = await import('node:os');
  const path = await import('node:path');
  const blobs = new Set<string>(page.frames().map((f) => f.url()).filter((u) => u.startsWith('blob:')));
  for (const u of await page.locator('iframe, embed, object').evaluateAll((es) => es.map((e) => (e as HTMLIFrameElement).src || (e as HTMLObjectElement).data || ''))) {
    if (u.startsWith('blob:')) blobs.add(u);
  }
  for (const u of blobs) {
    const b64 = await page.evaluate(async (url) => {
      const buf = new Uint8Array(await (await fetch(url)).arrayBuffer());
      let s = '';
      for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      return btoa(s);
    }, u).catch(() => '');
    if (!b64) continue;
    const file = path.join(nodeOs.tmpdir(), `mb_preview_info_${Date.now()}.pdf`);
    fs.writeFileSync(file, Buffer.from(b64, 'base64'));
    try {
      const out = execFileSync('python', ['-I', '-c', 'import sys,pypdf\nr=pypdf.PdfReader(sys.argv[1])\nb=r.pages[0].mediabox\nprint(float(b.width)/72, float(b.height)/72, len(r.pages), sum(len(p.images) for p in r.pages))', file], { encoding: 'utf-8' });
      const [w, h, n, im] = out.trim().split(/\s+/).map(Number);
      return { widthIn: w, heightIn: h, pages: n, images: im };
    } catch { /* not a PDF */ } finally {
      fs.rmSync(file, { force: true });
    }
  }
  return null;
}

/** A 1x1 PNG written to `dir` (logo upload test data); returns its path. */
export async function tinyPng(dir: string, name = 'QA_logo.png'): Promise<string> {
  const fs = await import('node:fs');
  const path = await import('node:path');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, name);
  fs.writeFileSync(file, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64'));
  return file;
}

/** Money values (12,345.67) printed in a text, as numbers. */
export const money = (s: string): number[] => (s.match(/\d[\d,]*\.\d{2}/g) ?? []).map((x) => os.num(x));

// ------------------------------------------------------------------ QA Garment bill (tests/sales/TC_GARM_084 steps)

export interface GridLine { item: string; qty: string; rate: string; amount: string }

/**
 * QA Garment: Sale > Bill (Cash Account: 'Ask Party in Retail Billing #1 = Don't Ask'), QA_Shirt variants by barcode, qty 1
 * each (TC_GARM_084: 11110005 Black/S, 11110006 Red/M), committed with F10. Returns the bill no., the grid line 1 and the
 * Invoice Value; the bill is NOT saved yet (call toPrintWindow).
 */
export async function garmentBill(app: App, barcodes: string[] = ['11110005']): Promise<{ billNo: string; line: GridLine; value: number }> {
  const page = app.page;
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  const billNo = await app.readValue('[formcontrolname="entryNo"]', 'bno');
  await app.press('Enter');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Shirt', { insideModal: true });
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Shirt"]');
  await app.press('Enter', { note: 'Enter on QA_Shirt opens its variant list' });
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  for (const [i, bc] of barcodes.entries()) {
    await app.click(`xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]]//div[@col-id="BarCode" and contains(.,"${bc}")]`, { insideModal: true, note: `Variant ${bc}` });
    await app.press('Enter');
    await app.sleep(1.5);
    await app.assertVisible(`#txt-qty-${i}:focus`);
    await app.press('Control+a');
    await app.press('1');
    await app.press('Enter');
    await app.sleep(2);
  }
  await app.press('Escape', { note: 'Close the variant list' });
  await app.sleep(1.5);
  await app.press('F10', { note: 'Commit the qty window to the bill' });
  await app.sleep(2.5);
  const cell = (c: string) => page.locator(`xpath=(//div[@row-index="0"]//div[@col-id="${c}"])[1]`).innerText().then((t) => t.trim());
  const line = { item: await cell('itemLinkID'), qty: await cell('quantity'), rate: await cell('salePurchaseRate'), amount: await cell('DisplayAmount') };
  const value = await invoiceValue(app);
  await app.note(`Grid line 1: ${JSON.stringify(line)}; Invoice Value ${value}; bill ${billNo}`);
  return { billNo, line, value };
}
