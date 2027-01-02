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
  const type = `xpath=(//*[normalize-space(text())="${docType}"])[1]`;
  // 1-Jan-2027 (pre, FE_IT_003 and the setup data): the document types came after the click's 5 s look for them, behind
  // the app's loading screen. Wait for the label as a user waits for the page (immediate when it is there)
  if (!(await app.page.locator(type).first().waitFor({ state: 'visible', timeout: 5000 }).then(() => true, () => false))) {
    await app.note(`the '${docType}' document type is not on the page yet: waiting for it`);
    await app.page.locator(type).first().waitFor({ state: 'visible', timeout: settings.TIMEOUT }).catch(() => undefined);
  }
  await app.click(type, { note: `Document type ${docType}` });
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
  // two tries: live 17-Dec-2026 (r5) one try failed with a 5 s click timeout after a failed bill (a window still open)
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      for (let i = 0; i < 4; i++) {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(600);
        await page.locator(`${M} #btnYes`).last().click({ timeout: 800 }).catch(() => undefined);
      }
      await page.goto(`${settings.BASE_URL}/print-template`, { waitUntil: 'domcontentloaded' });
      if (attempt > 1) await page.reload({ waitUntil: 'domcontentloaded' }).catch(() => undefined);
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
      // the junk copies on their own: a delete that fails (pre 1-Jan-2027: no Yes came) is reported and does not
      // redo the put-back above, which is already done
      for (const n of junk) {
        try {
          for (let k = 0; k < 4; k++) {
            const j = card(page, 'custom', n).filter({ hasNot: page.locator('.checkmark') }).first();
            if (!(await j.count())) break;
            await j.hover().catch(() => undefined);
            await j.locator('button[title="Delete"]').click({ force: true, timeout: 5000 });
            await page.locator(`${M} #btnYes`).last().click({ timeout: 5000 });
            await page.waitForTimeout(3500);
            console.log(`  [put back] deleted junk custom copy '${n}'`);
          }
        } catch (e) {
          console.log(`  [clean-up] could not delete the custom copy '${n}' (${docType}) - delete it by hand. ${String(e).slice(0, 120)}`);
        }
      }
      return;
    } catch (e) {
      console.log(`  [put back] ${docType} default try ${attempt} failed: ${String(e).slice(0, 160)}`);
    }
  }
  console.log(`  [put back] FAILED: set '${was.name}' as the ${docType} default by hand (Invoice Template > ${docType}).`);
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
export let lastBillNo = '';

/** Bill No. of the bill form behind the Print window (the bill just saved); '' when not readable. */
export async function savedBillNo(app: App): Promise<string> {
  const v = await app.page.locator('[formcontrolname="entryNo"]').first().inputValue({ timeout: 3000 }).catch(() => '');
  lastBillNo = v.trim();
  await app.note(`Saved bill no. = ${lastBillNo || '(not read)'}`);
  return lastBillNo;
}

export async function chemistBill(app: App, party = PARTY, opts: { qty?: string } = {}): Promise<void> {
  await id.saveSaleBill(app, party, undefined, opts);
  await app.waitText('Select Format');
  await app.sleep(2);
  await savedBillNo(app);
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
  // Multi Series = Yes with more than one series: a 'Select Series' window comes first (TC_CSAL_012, live)
  for (let i = 0; i < 20; i++) {
    if (await app.page.getByText('Select Series').first().isVisible().catch(() => false)) break;
    if (await app.page.getByText('Select Party').first().isVisible().catch(() => false)) break;
    await app.sleep(0.5);
  }
  if (await app.page.getByText('Select Series').first().isVisible().catch(() => false)) {
    const want = opts.series ?? 'Default';
    await app.click(`xpath=//ngb-modal-window//div[@role="row"]//div[@col-id="Name" and normalize-space()="${want}"]`, { insideModal: true, note: `Series ${want}` });
    await app.press('Enter', { note: 'Take the series' });
    await app.sleep(2);
  } else if (opts.series) {
    throw new Error(`No 'Select Series' window on a new document: series ${opts.series} cannot be chosen`);
  }
  await app.waitText('Select Party');
  await app.sleep(2);
  await app.fill('input#SearchBox >> visible=true', party, { insideModal: true, note: `Search ${party}` });
  await app.sleep(2.5);
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${party}"]`, { insideModal: true, note: `Pick ${party}` });
  await app.press('Enter');
  await app.sleep(3);
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Item"]]//*[normalize-space()="×"]', { optional: true, insideModal: true });
  await app.click('[formcontrolname="PatientName"]', { optional: true });
  await app.press('Space', { optional: true, note: 'Open the patient list' });
  await app.clickText('Sample Patient', { insideModal: true, optional: true });
  await app.sleep(2);
  // live 17-Dec-2026 (Sale Challan): picking the patient puts the party back to 'Sample Ledger' - pick the party again,
  // as invoiceDesign.saveSaleBill (TC_038) does
  if ((await app.page.locator('[formcontrolname="ledgerName"]').inputValue().catch(() => '')).trim() !== party) {
    await app.click('[formcontrolname="ledgerName"]');
    await app.press('Space');
    await app.waitText('Select Party');
    await app.sleep(2);
    await app.fill('input#SearchBox >> visible=true', party, { insideModal: true, note: `Search ${party}` });
    await app.sleep(2.5);
    await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${party}"]`, { insideModal: true, note: `Pick ${party} again` });
    await app.press('Enter');
    await app.sleep(3);
  }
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
  // 17-Dec-2026 (FE_IT_021 r4): QA Grocery's new bill opened on Cash Account with no 'Select Party' window; this helper picks
  // the party there, so make sure 'Ask Party in Retail Billing' = Ask (as invoiceDesign.saveSaleBill; put back by the fixture)
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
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
    if (await app.page.locator(`#txt-quantity-${i}`).isVisible().catch(() => false)) {
      await app.press('Control+A', { target: `#txt-quantity-${i}` });
      await app.fill(`#txt-quantity-${i}`, String(ln.qty), { note: `Qty ${ln.qty}` });
      await app.press('Enter', { target: `#txt-quantity-${i}` });
    } else {
      // 17-Dec-2026 (FE_IT_025 r4): QA Grocery is multi-unit - the qty column is 'PCS' (Unit-1) and after the lot it has the
      // focus without an open box: typing the digits opens it (grid keyboard entry), Enter takes them
      for (const ch of String(ln.qty)) await app.press(ch, { note: `Qty ${ln.qty} (focused qty cell)` });
      await app.sleep(0.5);
      await app.press('Enter', { note: 'Qty: next column' });
    }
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
export async function latestBill(app: App, party?: string, billNo?: string): Promise<ListBill> {
  await id.leaveSaleBill(app);
  await app.press('Alt+m', { note: 'Sale Bill list (Alt+M)' });
  await app.waitText('Bill No.');
  await app.sleep(4);
  const rows = app.page.locator('div[role="row"][row-index]').filter({ has: app.page.locator('[col-id="entryNo"]') });
  const mine = party ? rows.filter({ hasText: party }) : rows;
  // live r6 17-Dec-2026 (FE_IT_008): the list is oldest first and ag-grid draws only the rows in view - a new bill at the
  // bottom of a long day was not in the DOM. When the row is not drawn, type the bill no. (else the party) in the list's
  // own Search box, the way a user finds it.
  const wanted = billNo ? mine.filter({ has: app.page.locator('[col-id="entryNo"]', { hasText: new RegExp(`^\\s*${billNo}\\s*$`) }) }) : mine;
  if (!(await wanted.first().isVisible().catch(() => false)) && (billNo || party)) {
    const box = app.page.locator('main input#SearchBox >> visible=true').first();
    await box.click().catch(() => undefined);
    await box.fill(billNo || party!);
    await app.note(`Sale Bill list: row not drawn - searched "${billNo || party}" in the list Search box`);
    await app.sleep(3);
  }
  await expect(mine.first(), `a bill${party ? ` of ${party}` : ''} in the Sale Bill list`).toBeVisible({ timeout: 20000 });
  // live 17-Dec-2026: the list is OLDEST first (Today filter) - the newest bill is the one with the highest Bill No.
  const nos = (await mine.locator('[col-id="entryNo"]').allInnerTexts()).map((t) => t.trim());
  const newest = billNo && nos.includes(billNo) ? billNo : nos.reduce((a, b) => (Number(b.replace(/\D/g, '')) > Number(a.replace(/\D/g, '')) ? b : a), nos[0]);
  const row = mine.filter({ has: app.page.locator(`[col-id="entryNo"]`, { hasText: new RegExp(`^\\s*${newest}\\s*$`) }) }).first();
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
  // live 17-Dec-2026: the top 'Print' (#btn-Print) printed the ticked bill straight away (Printout 'Print: 1', no Select
  // Format window), so the row's own print icon (Action column) is used first; #btn-Print / P only when there is none
  const fmt = app.page.locator(`${M} select#format`);
  // the Action column is a pinned ag-grid part: its row is a separate div with the same row-index (button.mksBtn.print)
  const rowIndex = await app.page.locator(`xpath=(//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="${no}"]])[1]`).getAttribute('row-index');
  await app.click(`div[role="row"][row-index="${rowIndex}"] button.mksBtn.print >> visible=true`, { optional: true, note: `Print icon of bill ${no} (Action column)` });
  await fmt.waitFor({ state: 'visible', timeout: 8000 }).catch(() => undefined);
  if (!(await fmt.isVisible().catch(() => false))) await app.click('#btn-Print', { optional: true, note: 'Print (#btn-Print)' });
  await fmt.waitFor({ state: 'visible', timeout: 8000 }).catch(() => undefined);
  if (!(await fmt.isVisible().catch(() => false))) await app.press('p', { optional: true, note: 'P Print' });
  await app.waitText('Select Format');
  await app.sleep(3);
}

// ------------------------------------------------------------------ ledger Invoice Format (Others sub window)

/**
 * Ledger form: tab 'Others' (bottom tab bar), then its 'Others: + Add Details' button (#btnOthers, live 17-Dec-2026) - the
 * sub window with the Invoice Format. The window's controls are written to the step log (its ids were not read yet).
 */
export async function openLedgerOthers(app: App): Promise<void> {
  await app.click('xpath=(//*[self::a or self::li or self::button or self::span][normalize-space()="Others"][not(ancestor::ngb-modal-window)][not(@id="btnOthers")])[last()]', { note: "Tab 'Others'" });
  await app.sleep(1);
  await app.click('#btnOthers >> visible=true', { note: "Others: '+ Add Details' (#btnOthers)" });
  await app.sleep(2.5);
  const ctrls = await app.page.locator(M).last().evaluate((w) => [...w.querySelectorAll('select, input, button')].map((e) => {
    const el = e as HTMLSelectElement;
    const opts = el.tagName === 'SELECT' ? `[${[...el.options].map((o) => o.text.trim()).slice(0, 15).join('|')}]` : '';
    return `${el.tagName}#${el.id}.${el.getAttribute('formcontrolname') ?? ''}=${(el.value ?? '').slice(0, 20)}${opts}${el.tagName === 'BUTTON' ? `'${el.innerText.trim()}'` : ''}`;
  }).join(' ; ')).catch((e) => `not read: ${String(e).slice(0, 80)}`);
  await app.note(`Ledger Others window controls: ${ctrls}`);
}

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
    await openLedgerForm(app, party);
  }
  await openLedgerOthers(app);
  await app.sleep(2);
  const f1 = `${M} [formcontrolname="InvoiceFormat1"]`;
  if (format === null) {
    await app.select(f1, 'Default', { insideModal: true, note: 'Invoice Format: Default' });
  } else {
    await app.select(f1, 'Select', { insideModal: true, note: 'Invoice Format: Select' });
    await app.select(`${M} [formcontrolname="InvoiceFormat2"]`, 'Invoice Template', { insideModal: true, optional: true, note: 'Template (not designer)' });
    await app.sleep(1);
    await app.select(`${M} [formcontrolname="templateLinkId"]`, format, { insideModal: true, note: `Invoice Format ${format}` });
  }
  await app.sleep(1);
  // live 17-Dec-2026: the 'Other Info' window's own button is #btn-Save ('F10 Save' on a new ledger, 'F10 Update' on a saved one); 'ngb-modal-window #btn-Save' first
  // resolved to a hidden one (r5), so the one inside the Other Info window is taken
  await app.click('xpath=(//ngb-modal-window[.//*[normalize-space()="Other Info"]]//button[contains(normalize-space(),"Save") or contains(normalize-space(),"Update")])[last()]', { insideModal: true, note: "Other Info: 'F10 Save'" });
  await app.sleep(1.5);
  const read = watchMessages(app);
  await app.press('F10', { note: 'Save the ledger' });
  await app.waitText('Successfully');
  await app.note(`Ledger save answered: ${await read()}`);
  await app.sleep(2);
  await app.goto('/dashboard');
}

/**
 * Ledger master list (Master > Ledger, /party): search `party` and open its FORM with the row's edit button. Live
 * 17-Dec-2026: Enter on the row opens the ledger REPORT, not the form; the edit button (button[id^="Grideditbtn"]) sits
 * in the pinned Action part of the row (a separate div with the same row-index).
 */
export async function openLedgerForm(app: App, party: string): Promise<void> {
  await app.openScreen('party');
  await app.sleep(3);
  await app.fill('input#SearchBox >> visible=true', party, { note: `Search ${party}` });
  const cell = app.page.locator(`xpath=(//div[@role="row"]//div[@col-id][normalize-space()="${party}"])[1]`);
  await cell.waitFor({ state: 'visible', timeout: 15000 });
  const n = await app.page.locator(`xpath=//div[@role="row"]//div[@col-id][normalize-space()="${party}"]`).count();
  if (n > 1) await app.note(`NOTE: ${n} ledgers named ${party} in the list - the first is used`);
  const rowIndex = await cell.locator('xpath=ancestor::div[@role="row"][1]').getAttribute('row-index');
  await app.click(`div[role="row"][row-index="${rowIndex}"] button[id^="Grideditbtn"] >> visible=true`, { note: `Edit ledger ${party}` });
  await app.sleep(4);
}

/** True when a ledger named `party` is in the Ledger master list (search box). */
export async function partyExists(app: App, party: string): Promise<boolean> {
  await app.openScreen('party');
  await app.sleep(3);
  await app.fill('input#SearchBox >> visible=true', party, { note: `Search ${party}` });
  const hit = await app.page.locator(`xpath=(//div[@role="row"]//div[@col-id][normalize-space()="${party}"])[1]`)
    .waitFor({ state: 'visible', timeout: 12000 }).then(() => true, () => false);
  await app.note(`Ledger ${party} ${hit ? 'exists' : 'is missing'}`);
  await app.goto('/dashboard');
  return hit;
}

/** Ensure step: the ledger `party` (Sundry Debtors) exists with Others > Invoice Format = `format` (created when absent). */
export async function ensurePartyFormat(app: App, party: string, format: string): Promise<void> {
  await setPartyFormat(app, party, format, !(await partyExists(app, party)));
  expect(await readPartyFormat(app, party), `ledger ${party} > Other Info > Invoice Format is saved as ${format}`).toBe(format);
}

/** The ledger's Invoice Format shown in Other Info (templateLinkId, '' when Invoice Format = Default). Closes without saving. */
export async function readPartyFormat(app: App, party: string): Promise<string> {
  await openLedgerForm(app, party);
  await openLedgerOthers(app);
  await app.sleep(1);
  const kind = ((await app.page.locator(`${M} [formcontrolname="InvoiceFormat1"]`).last().evaluate((e) => (e as HTMLSelectElement).selectedOptions?.[0]?.text ?? '').catch(() => '')) || '').trim();
  const sel = app.page.locator(`${M} [formcontrolname="templateLinkId"]`).last();
  const v = kind === 'Default' ? '' : ((await sel.evaluate((e) => (e as HTMLSelectElement).selectedOptions?.[0]?.text ?? '').catch(() => '')) || '').trim();
  await app.note(`Ledger ${party} > Other Info > Invoice Format = ${kind} '${v}'`);
  for (let i = 0; i < 3; i++) {
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    await app.click(`${M} #btnYes`, { optional: true, insideModal: true, note: 'Close without saving: Yes' });
  }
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
  // 17-Dec-2026 (FE_IT_016/025): the Preview opens the PDF in a new tab: its blob URL (or a frame of it) counts too;
  // the newest tab first
  for (const p of [...page.context().pages()].reverse()) {
    if (p === page) continue;
    if (p.url().startsWith('blob:')) blobs.add(p.url());
    for (const f of p.frames()) if (f.url().startsWith('blob:')) blobs.add(f.url());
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

// ------------------------------------------------------------------ printed PDFs (blob frames) - FE_IT_004, 17-Dec-2026

const STUB_PRINT = `(() => { try { const w = window; const top = w.top || w; if (!w.__mbOrigPrint) w.__mbOrigPrint = w.print; w.print = () => { top.__mbPrints = (top.__mbPrints || 0) + 1; }; } catch (e) {} })()`;
const UNSTUB_PRINT = `(() => { try { if (window.__mbOrigPrint) { window.print = window.__mbOrigPrint; delete window.__mbOrigPrint; } } catch (e) {} })()`;

/** The blob: URLs of the PDFs the page holds now (frames, iframes, embeds). */
export async function blobUrls(page: Page): Promise<Set<string>> {
  const s = new Set<string>(page.frames().map((f) => f.url()).filter((u) => u.startsWith('blob:')));
  for (const u of await page.locator('iframe, embed, object').evaluateAll((es) => es.map((e) => (e as HTMLIFrameElement).src || (e as HTMLObjectElement).data || '')).catch(() => [] as string[])) {
    if (u.startsWith('blob:')) s.add(u);
  }
  return s;
}

/** Text of the PDF at a blob: URL ('' when it is not a PDF). */
export async function pdfText(page: Page, url: string): Promise<string> {
  const { execFileSync } = await import('node:child_process');
  const fs = await import('node:fs');
  const nodeOs = await import('node:os');
  const path = await import('node:path');
  const b64 = await page.evaluate(async (u) => {
    const buf = new Uint8Array(await (await fetch(u)).arrayBuffer());
    let s = '';
    for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return btoa(s);
  }, url).catch(() => '');
  if (!b64) return '';
  const file = path.join(nodeOs.tmpdir(), `mb_it_${Date.now()}.pdf`);
  fs.writeFileSync(file, Buffer.from(b64, 'base64'));
  try {
    return execFileSync('python', ['-I', '-c', 'import sys,pypdf\nr=pypdf.PdfReader(sys.argv[1])\nprint("\\n".join((p.extract_text() or "") for p in r.pages))', file], { encoding: 'utf-8' });
  } catch {
    return '';
  } finally {
    fs.rmSync(file, { force: true });
  }
}

/** What is on the page now that can hold a print: the frames and the PDF blob URLs. */
export interface PrintMark { frames: Set<import('@playwright/test').Frame>; blobs: Set<string>; pages?: Set<Page> }
export async function printMark(page: Page): Promise<PrintMark> {
  return { frames: new Set(page.frames()), blobs: await blobUrls(page), pages: new Set(page.context().pages()) };
}

/**
 * Wait (up to `secs`) for print content that was not there at `before`: the text of a new PDF blob, or of a new frame
 * (live 17-Dec-2026 the after-save Preview gave no PDF blob: the print is drawn in a frame). '' when nothing came.
 */
export async function newPrintText(page: Page, before: PrintMark, secs = 30): Promise<string> {
  // the longest new content, once it stops growing (live r6: the first frame text read was a 174-char shell of the preview)
  let last = -1;
  let best = '';
  for (let i = 0; i < secs; i++) {
    const texts: string[] = [];
    for (const u of await blobUrls(page)) if (!before.blobs.has(u)) texts.push(await pdfText(page, u));
    for (const f of page.frames()) {
      if (before.frames.has(f) || f === page.mainFrame() || /chatbot|google|youtube|vimeo/i.test(f.url())) continue;
      texts.push(await f.locator('body').innerText({ timeout: 2000 }).catch(() => ''));
    }
    // 17-Dec-2026 (FE_IT_016 r11): the after-save Preview showed nothing in the page; it can open the print in a new tab
    // (a blob PDF or an HTML page): read new tabs too
    if (before.pages) {
      for (const p of page.context().pages()) {
        if (before.pages.has(p) || p === page) continue;
        const u = p.url();
        if (u.startsWith('blob:')) texts.push(await pdfText(page, u));
        else texts.push(await p.locator('body').innerText({ timeout: 2000 }).catch(() => ''));
      }
    }
    best = texts.reduce((x, y) => (y.trim().length > x.trim().length ? y : x), '');
    const n = best.trim().length;
    if (n > 300 && n === last) return best;
    last = n;
    await page.waitForTimeout(1500);
  }
  return best;
}

/** Print window after a save: Preview of the selected format; returns the text of what it shows (PDF or frame). */
export async function previewPdf(app: App): Promise<string> {
  const before = await printMark(app.page);
  await app.page.locator(`${M} button[title="Preview"], ${M} button[id^="preview"]`).first().click();
  const t = await newPrintText(app.page, before);
  if (t.trim()) return t;
  // fall back: everything the preview shows (window text, frames, PDF) - invoiceDesign.previewText
  return id.previewText(app.page);
}

/**
 * Print window: choose `format` in Select Format, then Preview and wait for the new print content (previewPdf). Added
 * 17-Dec-2026: invoiceDesign.previewWith reads after a fixed 10 s and returned only the Print window text (FE_IT_016/023 r4).
 */
export async function previewFormat(app: App, format: string): Promise<string> {
  const offered = await id.printFormats(app.page);
  if (!offered.includes(format)) throw new Error(`Select Format does not offer "${format}". Offered: ${offered.join(', ') || '(nothing)'}`);
  await app.page.locator(`${M} select#format`).selectOption({ label: format });
  await app.sleep(1);
  const text = await previewPdf(app);
  await app.note(`Preview of ${format}: ${flat(text).slice(0, 300)}`);
  return text;
}

/**
 * Sale Bill list (open): print bill `no` with its row print icon (Action column). Live 17-Dec-2026 in QA GST Chemist the list
 * print does NOT open the 'Select Format' window: it prints straight away (window.print, counted as 'Print: 1'). Returns the
 * format preselected when a Select Format window does come, else null, and the text of the PDF that was printed.
 * window.print is replaced by a counter meanwhile (no OS print dialog).
 */
export async function listPrint(app: App, no: string): Promise<{ format: string | null; text: string }> {
  const page = app.page;
  await app.click(`xpath=(//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="${no}"]])[1]//div[@col-id="entryNo"]`, { note: `Select bill ${no}` });
  await app.sleep(1.5);
  const stub = (f: import('@playwright/test').Frame) => { f.evaluate(STUB_PRINT).catch(() => undefined); };
  page.on('frameattached', stub);
  page.on('framenavigated', stub);
  for (const f of page.frames()) stub(f);
  try {
    const before = await printMark(page);
    const rowIndex = await page.locator(`xpath=(//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="${no}"]])[1]`).getAttribute('row-index');
    await app.click(`div[role="row"][row-index="${rowIndex}"] button.mksBtn.print >> visible=true`, { note: `Print icon of bill ${no} (Action column)` });
    const fmt = page.locator(`${M} select#format`);
    for (let i = 0; i < 30; i++) {
      if (await fmt.isVisible().catch(() => false)) return { format: await selectedFormat(page), text: '' };
      if ((await blobUrls(page)).size > before.blobs.size || page.frames().length > before.frames.size) break;
      await app.sleep(1);
    }
    const text = await newPrintText(page, before, 15);
    const prints = await page.evaluate(() => (window as unknown as { __mbPrints?: number }).__mbPrints ?? 0).catch(() => 0);
    await app.note(`List print of bill ${no}: no Select Format window; printed PDF ${text.length} chars, window.print called ${prints}x`);
    return { format: null, text };
  } finally {
    page.off('frameattached', stub);
    page.off('framenavigated', stub);
    await page.evaluate(UNSTUB_PRINT).catch(() => undefined);
  }
}

/**
 * Ensure step (live 17-Dec-2026): the ledger Others > Invoice Format list offers only the company's own (Custom Template)
 * Sale Bill templates. A company copy of the predefined `name` is made when absent the way the app makes one - Set as
 * Default on the predefined card - and the default noted before is set again at once (the copy stays, not default).
 */
export async function ensureCustomTemplate(app: App, docType: string, name: string): Promise<boolean> {
  await openTemplates(app, docType);
  if ((await names(app.page, 'custom')).some((n) => nameRe(name).test(n))) {
    await app.note(`TEST DATA: ${docType} company template '${name}' is there`);
    return false;
  }
  const was = await defaultCard(app.page);
  await app.note(`TEST DATA: ${docType} company template '${name}' is missing - making it (Set as Default on the predefined card, then '${was?.name}' default again)`);
  await showMore(app);
  await setAsDefault(app, 'predef', name);
  await putBackDefault(app.page, docType, was, []);
  await openTemplates(app, docType);
  expect(await names(app.page, 'custom'), `company template '${name}' now exists`).toContain(name);
  // 17-Dec-2026 (FE_IT_013, QA GST Billing General): when no default was marked before, the new copy stays default and
  // cannot be un-marked; the caller deletes the copy at the end (returns true = made here)
  if (was) expect((await defaultCard(app.page))?.name, 'the default is as before').toBe(was.name);
  else await app.note(`TEST DATA: no ${docType} default was marked before; the new copy '${name}' is default until it is deleted`);
  return true;
}

/**
 * Setup data (1-Jan-2027, FE_IT_008 on pre): the company has a default `docType` template. MargBooks gives a new company
 * one only when its first invoice runs the first-invoice flow (FirstSaleBilleTemplateSet), so a QA company made fresh on
 * a new server has none, and every test that reads "the company default" fails its precondition. Nothing is changed when
 * a default is marked. Otherwise a company (custom) template is made default when there is one, else the first
 * predefined card (the app then makes its company copy, as the first-invoice flow does). 'there' | 'set'.
 */
export async function ensureDefaultTemplate(app: App, docType = 'Sale Bill'): Promise<'there' | 'set'> {
  await openTemplates(app, docType);
  const page = app.page;
  // never change a default that is there: wait for the cards (openTemplates only sleeps 4 s; a slow server draws them
  // later), give the checkmark its moment, and look behind 'Show More' too, before deciding that none is marked
  const cards = page.locator(areaSel('predef')).locator('.card.print-thumb');
  if (!(await cards.first().waitFor({ state: 'visible', timeout: 30000 }).then(() => true, () => false))) {
    throw new Error(`Template Customize - ${docType} showed no predefined template in 30 s: nothing was changed`);
  }
  const marked = async () => {
    for (let i = 0; i < 5; i++) {
      if (await defaultCard(page)) return true;
      await app.sleep(1);
    }
    return false;
  };
  if (await marked()) return 'there';
  if ((await showMore(app)) && (await marked())) return 'there';
  const custom = await names(page, 'custom');
  if (custom.length) {
    await setAsDefault(app, 'custom', custom[0]);
  } else {
    // the invoice-format specs use 'Full-Page' as a party's own format, so a 'Full-Page' default would make them
    // prove nothing: the first other predefined template, as the first-invoice flow would offer it
    const predef = await names(page, 'predef');
    const pick = predef.find((n) => !/^full[-\s]?page$/i.test(n)) || predef[0];
    if (!pick) throw new Error(`Template Customize offers no ${docType} template to make default`);
    await setAsDefault(app, 'predef', pick);
  }
  await openTemplates(app, docType);
  const now = await defaultCard(app.page);
  if (!now) throw new Error(`'Set as Default' did not mark a ${docType} template`);
  await app.note(`TEST DATA: ${docType}: '${now.name}' is now the company's default template (there was none)`);
  return 'set';
}

// ------------------------------------------------------------------ Template Studio tabs / 'Save as Template' (added 17-Dec-2026)
// Reviewer of 'Template 2.xlsx' (FE_IT_015-026, 'Correct Steps'): the editor is 'Template Studio' (pencil = Customize); its tabs
// General / Company / Party / Item Table / Footer (anchors #general, #company, #patient, #itemtable, #footer - read live in
// FE_ID_017/018); a new copy is saved by ticking 'Save as Template' (#savetemplate), typing the name and clicking Save.

export type StudioTab = 'general' | 'company' | 'patient' | 'itemtable' | 'footer';

/** Template Studio: open a tab by its anchor (#general, #company, #patient, #itemtable, #footer). */
export async function studioTab(app: App, tab: StudioTab): Promise<void> {
  await app.page.locator(`${M} a[href="#${tab}"]`).first().click({ timeout: 30000 });
  await app.sleep(1);
}

/** Template Studio: tick 'Save as Template' (#savetemplate) when it is not ticked; fails when it stays unticked. */
export async function tickSaveAsTemplate(app: App): Promise<void> {
  const tick = app.page.locator(`${M} #savetemplate`);
  if (!(await tick.isChecked().catch(() => false))) {
    await app.page.locator(M).getByText('Save as Template', { exact: true }).click().catch(async () => { await tick.check({ force: true }); });
    await app.sleep(1);
  }
  await expect(tick, "'Save as Template' is ticked").toBeChecked();
}

/** Template Studio: tick 'Save as Template', type `name`, Save; waits for 'Template Saved Successfully' and the editor to close. */
export async function saveAsTemplate(app: App, name: string): Promise<void> {
  await tickSaveAsTemplate(app);
  await saveAs(app, name);
}

/**
 * The card to customise for 'the default template' without touching a shared company template: the default card itself when
 * it is predefined; when the default is a company (custom) card, the predefined card of the same name when there is one, else
 * `fallback`. Saving a custom card under a new name renames it (FE_IT_015), which would rename the company default.
 */
export async function defaultSource(app: App, fallback: string): Promise<{ area: Area; name: string; default: string }> {
  const def = await defaultCard(app.page);
  if (def?.area === 'predef') return { area: 'predef', name: def.name, default: def.name };
  const want = def?.name ?? fallback;
  if (!(await card(app.page, 'predef', want).count())) await showMore(app);
  if (await card(app.page, 'predef', want).count()) return { area: 'predef', name: want, default: def?.name ?? '' };
  return { area: 'predef', name: fallback, default: def?.name ?? '' };
}
