/**
 * Shared steps of the Invoice Designer specs FE_ID_002-054 written from Downloads/TestCases (3).xlsx, sheet
 * "Invoice Designer" (14-Dec-2026). Built on lib/invoiceDesign.ts (live-verified selectors of 11-Dec-2026), which is
 * NOT changed here.
 *
 * Two editors are covered by the sheet:
 *  - Manage Template (/setup/managetemplate): the FastReport 'Marg Books Online Designer' (iframe), Set Default,
 *    Export (window 'File Name' #txtGroupName + #btn-Save, seen on the screen 11-Dec-2026), Import (input#fileType).
 *  - Invoice Template (/print-template, 'Template Customize'): design cards (Customise pencil a[title="Customise"],
 *    trash button[title="Delete"], 'Set as Default'), the editor (input[name="myTitle"], name box
 *    input[formcontrolname="name"], '.save-temp' Save, #savetemplate 'Save as Template').
 *
 * 'Control Room > Invoice Format = Invoice Design / Invoice Template' of the sheet is no longer on the screen: it is
 * Control Room > Manage Invoice Layout > Sale > Bill = Invoice Designer / Invoice Template + Format Name
 * (lib/invoiceDesign.ts useBillLayout / putBackBillLayout; reviewer of the earlier sheet: "we have now invoice layout
 * option").
 *
 * Every selector not seen live is marked `TODO live:` where it is used.
 */
import * as fs from 'node:fs';
import type { Frame, Page } from '@playwright/test';
import type { App } from './app';
import * as id from './invoiceDesign';
import { appMessages, getToasts, pageNow } from './safety';
import { settings } from './config';

export const M = 'ngb-modal-window ';
export const TITLE = 'ngb-modal-window input[name="myTitle"]';
export const NAME_BOX = 'ngb-modal-window input[formcontrolname="name"]';
export const SAVE_AS_TEMPLATE = 'ngb-modal-window #savetemplate';
export const PARTY = 'QA_Party_Debtor';
export const SET_DEFAULT_ASK = 'Are you sure you want to set this as a default template?';
export const DELETE_ASK = 'Are you sure you want to delete the selected Record?';

const pad = (n: number) => String(n).padStart(2, '0');

/** A name no other run uses: <prefix>_<ddHHmmss>. */
export function freshName(prefix: string): string {
  const d = new Date();
  return `${prefix}_${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

/** '1,234.50' -> 1234.5 (null when there is no number). */
export const money = (t: string | null | undefined): number | null => {
  const m = String(t ?? '').replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
  return m ? parseFloat(m[0]) : null;
};

/** The amount printed after 'Grand Total' (template) or the [FooterData.Grand_Total] value (design). */
export function grandTotal(text: string): number | null {
  const m = text.replace(/\s+/g, ' ').match(/Grand\s*Total[^0-9]{0,30}([0-9][0-9,]*\.\d{2})/i);
  return m ? money(m[1]) : null;
}

/** Messages the app showed since `since` (page time): toasts + open alert windows. */
export async function messagesSince(app: App, since: number): Promise<string> {
  const page = app.page;
  const toasts = (await getToasts(page)).filter((t) => Number(t.at) >= since).map((t) => String(t.t).trim()).filter(Boolean);
  const boxes = await page.locator('.toast-message, .swal2-popup, ngb-modal-window .modal-body:visible').allInnerTexts().catch(() => [] as string[]);
  return [...toasts, ...boxes.map((b) => b.replace(/\s+/g, ' ').trim())].filter(Boolean).join(' | ');
}

export async function now(app: App): Promise<number> {
  return pageNow(app.page);
}

// ------------------------------------------------------------------------------------------ test files

const PNG_1PX = 'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==';
const JPG_1PX = '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
const GIF_1PX = 'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

/** Write a small test file into the test's output folder; returns its path. `big`: a PNG padded to ~5 MB. */
export function testFile(app: App, name: string, kind: 'png' | 'jpg' | 'gif' | 'big-png' | 'pdf' | 'text'): string {
  const p = app.testInfo.outputPath(name);
  let body: Buffer;
  if (kind === 'png') body = Buffer.from(PNG_1PX, 'base64');
  else if (kind === 'jpg') body = Buffer.from(JPG_1PX, 'base64');
  else if (kind === 'gif') body = Buffer.from(GIF_1PX, 'base64');
  else if (kind === 'big-png') body = Buffer.concat([Buffer.from(PNG_1PX, 'base64'), Buffer.alloc(5 * 1024 * 1024, 0)]);
  else if (kind === 'pdf') body = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');
  else body = Buffer.from('QA plain text, not a design\n');
  fs.writeFileSync(p, body);
  return p;
}

// ------------------------------------------------------------------------------------------ Manage Template (FastReport)

/** Invoice Design > password > Report Type Sale Bill > the design (made when missing) open in the designer. */
export async function openSaleDesign(app: App, name: string): Promise<Frame> {
  await id.openManageTemplate(app);
  await id.chooseSaleBill(app);
  await id.ensureDesign(app, name);
  return id.openDesign(app, name);
}

/** Manage Template again from the Dashboard, Report Type Sale Bill (the Report list is fresh). */
export async function reopenSaleBill(app: App): Promise<void> {
  await app.goto('/dashboard');
  await id.openManageTemplate(app);
  await id.chooseSaleBill(app);
}

/** Set Default on the open design; the confirmation is answered `answer`. */
export async function setDefaultDesign(app: App, answer: 'Yes' | 'No'): Promise<void> {
  await app.page.locator('[id="btn-Set Default"]').click();
  await app.waitText(SET_DEFAULT_ASK);
  await app.click(answer === 'Yes' ? '#btnYes' : '#btnNo', { insideModal: true, note: `Set Default: ${answer}` });
  await app.sleep(answer === 'Yes' ? 4 : 2);
}

/** Export the open design under `fileName` (window 'File Name' -> Save, seen live 11-Dec-2026); returns the saved path. */
export async function exportDesign(app: App, fileName: string): Promise<{ path: string; suggested: string }> {
  const page = app.page;
  await page.locator('[id="btn-Export"]').click();
  await app.waitText('File Name');
  await page.locator(`${M}#txtGroupName`).fill(fileName);
  const dl = page.waitForEvent('download', { timeout: 60000 });
  await page.locator(`${M}#btn-Save`).click();
  const download = await dl;
  const saved = app.testInfo.outputPath(download.suggestedFilename());
  await download.saveAs(saved);
  return { path: saved, suggested: download.suggestedFilename() };
}

// ------------------------------------------------------------------------------------------ print

/** The format pre-selected in the open Print window (select#format). */
export async function selectedFormat(page: Page): Promise<string> {
  await page.locator('ngb-modal-window select#format').waitFor({ state: 'visible', timeout: 30000 });
  return (await page.locator('ngb-modal-window select#format').evaluate((e) => (e as HTMLSelectElement).selectedOptions[0]?.text.trim() ?? '')) || '';
}

/**
 * Sale Bill list -> the bill (`billNo`, else the newest row) -> Print. Returns the bill number, the formats offered and
 * the one pre-selected ([] / '' when the bill prints at once without a format window).
 */
export async function printFromSaleList(app: App, billNo?: string): Promise<{ billNo: string; formats: string[]; selected: string }> {
  const page = app.page;
  await app.goto('/dashboard');
  await app.openScreen('sale_list');
  await app.sleep(4);
  const row = billNo
    ? page.locator('div[row-index]').filter({ hasText: billNo }).first()
    : page.locator('div[row-index="0"]').filter({ hasText: /\d{3,}/ }).first();
  const no = (await row.locator('[col-id="entryNo"]').innerText()).trim();
  await row.locator('[col-id="entryNo"]').click();
  await app.sleep(1.5);
  await page.locator('#btn-Print').click();
  await app.sleep(8);
  const open = await page.locator('ngb-modal-window select#format').isVisible().catch(() => false);
  const formats = open ? (await page.locator('ngb-modal-window select#format option').allTextContents()).map((s) => s.trim()) : [];
  const selected = open ? await selectedFormat(page) : '';
  await app.note(`Sale Bill list print of ${no}: offered [${formats.join(', ')}], pre-selected "${selected}"`);
  return { billNo: no, formats, selected };
}

/** In the open Print window: choose `format` (or keep the pre-selected one) and Preview; returns the printed text. */
export async function previewOpen(app: App, format?: string): Promise<string> {
  const page = app.page;
  if (await page.locator('ngb-modal-window select#format').isVisible().catch(() => false)) {
    return id.previewWith(app, format ?? (await selectedFormat(page)));
  }
  return id.previewText(page);
}

/** The newest Bill No. in the Sale Bill list. */
export async function newestBillNo(app: App): Promise<string> {
  await app.goto('/dashboard');
  await app.openScreen('sale_list');
  await app.sleep(4);
  return (await app.page.locator('div[row-index="0"] [col-id="entryNo"]').first().innerText()).trim();
}

/**
 * Save a sale bill in QA GST Chemist with id.saveSaleBill (1 x QA_Item_GST12, the passing TC_038 steps); preview it
 * with `format` in the Select Format window after save; leave the bill. Returns the printed text and the Bill No.
 */
export async function billAndPreview(app: App, format: string, opts: { party?: string; qty?: string; rate?: string; billDiscount?: string } = {}): Promise<{ text: string; billNo: string; offered: string[] }> {
  await id.saveSaleBill(app, opts.party ?? PARTY, undefined, { qty: opts.qty, rate: opts.rate, billDiscount: opts.billDiscount });
  await app.waitText('Select Format');
  const offered = await id.printFormats(app.page);
  const text = await id.previewWith(app, format);
  await id.closePrint(app);
  await id.leaveSaleBill(app);
  const billNo = await newestBillNo(app);
  return { text, billNo, offered };
}

export interface Line { item: string; qty?: number; search?: string }

/**
 * A sale bill with several lines (any trade): Alt+N -> [Select Series: `series`] -> party -> [patient, chemist] ->
 * each line: Space on the item cell -> Select Item -> search -> Enter -> [batch window: Enter] -> qty -> Enter on rate
 * -> F10 until the Mode Of Payment window -> SAVE. Stops at the print window (like id.saveSaleBill).
 * TODO live: written from id.saveSaleBill (chemist, one line); the move to line 2+ (#txt-itemLinkID-<n>), the Select
 * Series window and non-batch items were not run live.
 */
export async function saleBillLines(app: App, party: string, lines: Line[], opts: { series?: string } = {}): Promise<void> {
  const page = app.page;
  await app.goto('/dashboard');
  await app.sleep(2);
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+n');
  await app.sleep(3);
  if (opts.series) {
    await app.waitText('Select Series');
    await app.clickText(opts.series, { insideModal: true, note: `Series ${opts.series}` });
    await app.press('Enter', { optional: true });
    await app.sleep(2);
  } else if (await page.getByText('Select Series').first().isVisible().catch(() => false)) {
    // several series and none asked for: the first (default) series, as Enter takes it
    await app.press('Enter', { note: 'Select Series: the first (default) series' });
    await app.sleep(2);
  }
  await app.waitText('Select Party');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', party, { insideModal: true, note: `Search ${party}` });
  await app.sleep(2.5);
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${party}"]`, { insideModal: true, note: `Pick ${party}` });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', party);
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Item"]]//*[normalize-space()="×"]', { optional: true, insideModal: true });
  // chemist companies ask a patient (TC_038); other trades have no patient box
  if (await page.locator('[formcontrolname="PatientName"]').isVisible().catch(() => false)) {
    await app.click('[formcontrolname="PatientName"]');
    await app.press('Space');
    await app.waitText('PATIENT LIST');
    await app.sleep(2);
    await app.clickText('Sample Patient', { insideModal: true });
    await app.sleep(2);
  }
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];
    await app.click(`xpath=(//div[@row-index="${i}"]//div[@col-id="itemLinkID"])[1]`, { note: `Item cell of line ${i + 1}` });
    await app.press('Space', { target: `#txt-itemLinkID-${i}`, note: 'Open Select Item' });
    await app.waitText('Select Item');
    await app.sleep(1.5);
    await app.fill('input#searchItems', ln.search ?? ln.item, { insideModal: true });
    await app.sleep(2.5);
    await app.press('Enter', { target: 'input#searchItems', note: `Take ${ln.item}` });
    await app.sleep(2);
    if (await page.getByText('Closing Qty.').first().isVisible().catch(() => false)) {
      await app.press('Enter', { note: 'Take the batch' });
      await app.sleep(1.5);
    }
    const qtyBox = (await page.locator(`#txt-unitToEnteredValue-${i}`).isVisible().catch(() => false)) ? `#txt-unitToEnteredValue-${i}` : `#txt-quantity-${i}`;
    await app.press('Control+a', { target: qtyBox });
    await app.fill(qtyBox, String(ln.qty ?? 1), { note: `Qty ${ln.qty ?? 1}` });
    await app.press('Enter', { target: qtyBox });
    await app.sleep(1.2);
    await app.press('Enter', { target: `#txt-salePurchaseRate-${i}`, note: 'Rate as offered' });
    await app.sleep(2);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true, note: 'Loss alert (below cost): Yes' });
  }
  await id.doctorIfRequired(app);
  await app.pressUntil('F10', 'This is the total amount you need to collect');
  await app.clickText('SAVE', { insideModal: true, note: 'SAVE (unpaid: party balance)' });
}

// ------------------------------------------------------------------------------------------ Invoice Template (cards + editor)

/** Pencil (Customise) on a custom card -> editor open. */
export async function editCustom(app: App, name: string): Promise<void> {
  await id.customCard(app.page, name).first().locator('a[title="Customise"]').click();
  await id.waitEditor(app);
}

/** Pencil on a predefined card (by name; the first card when no name) -> editor open. Returns the card's name. */
export async function editPredefined(app: App, name?: string | RegExp): Promise<string> {
  const page = app.page;
  const cards = page.locator(id.PREDEF_AREA).locator('.card.print-thumb');
  const card = name ? cards.filter({ has: page.locator('.card-footer', { hasText: name }) }).first() : cards.first();
  const n = (await card.locator('.card-footer').innerText()).trim();
  await card.locator('a[title="Customise"]').click();
  await id.waitEditor(app);
  return n;
}

/** Title Text of the open editor = `text` (typed as a user does). */
export async function setTitle(app: App, text: string): Promise<void> {
  const t = app.page.locator(TITLE);
  await t.click();
  await t.press('Control+a');
  await t.pressSequentially(text, { delay: 50 });
  await t.press('Tab');
  await app.sleep(1);
}

/** Save in the open editor with no name change and no auto-tick (the plain Save button). */
export function saveButton(page: Page) {
  return page.locator('ngb-modal-window .save-temp button', { hasText: 'Save' });
}

/** Save the open editor under `name`, wait for 'Template Saved Successfully' and for the editor to close. */
export async function saveAndClose(app: App, name: string): Promise<void> {
  await id.saveTemplateAs(app, name);
  await app.waitText('Template Saved Successfully');
  await app.page.locator(TITLE).waitFor({ state: 'hidden', timeout: 30000 });
  await app.sleep(3);
}

/**
 * Precondition: a custom Sale Bill design `name` exists (Invoice Template > Sale Bill is open). Made when missing:
 * pencil on the first predefined card (or `from`) -> optional title -> name -> Save (as FE_ID_016 does).
 */
export async function ensureCustom(app: App, name: string, opts: { title?: string; from?: string | RegExp } = {}): Promise<void> {
  if ((await id.customNames(app.page)).some((n) => n.toLowerCase() === name.toLowerCase())) return;
  await app.note(`Test data: custom design ${name} is missing - creating it`);
  await editPredefined(app, opts.from);
  if (opts.title) await setTitle(app, opts.title);
  await saveAndClose(app, name);
}

/** Trash icon on a custom card -> confirmation -> `answer`. Returns the messages seen after the answer. */
export async function trashCard(app: App, name: string, answer: 'Yes' | 'No'): Promise<string> {
  const page = app.page;
  const card = id.customCard(page, name).first();
  await card.hover();
  await app.sleep(0.8);
  await card.locator('button[title="Delete"]').click({ force: true });
  await app.waitText(DELETE_ASK);
  const since = await now(app);
  await page.locator(`${M}${answer === 'Yes' ? '#btnYes' : '#btnNo'}`).last().click();
  await app.sleep(4);
  return messagesSince(app, since);
}

/** 'Set as Default' on a card (custom first, else predefined) and the confirmation (if any) Yes. */
export async function setCardDefault(app: App, name: string): Promise<void> {
  const page = app.page;
  let card = id.customCard(page, name).first();
  if (!(await card.count())) card = page.locator(id.PREDEF_AREA).locator('.card.print-thumb').filter({ hasText: name }).first();
  await card.hover();
  await card.getByRole('button', { name: /Set as\s+Default/i }).click();
  await page.locator('#btnYes').click({ timeout: 3000 }).catch(() => undefined);
  await app.sleep(3);
}

/**
 * Name of the card marked default for Sale Bill. TODO live: the default card is assumed to carry '.checkmark' (the
 * mark id.deleteCustomCards uses to leave the default alone).
 */
export async function defaultCard(page: Page): Promise<string> {
  const c = page.locator(`${id.CUSTOM_AREA}, ${id.PREDEF_AREA}`).locator('.card.print-thumb').filter({ has: page.locator('.checkmark') }).first();
  if (!(await c.count())) return '';
  return (await c.locator('.card-footer').innerText().catch(() => '')).trim();
}

/** Put the Sale Bill default card back to `name` (raw Playwright: runs after a failure too). */
export async function restoreDefaultCard(page: Page, name: string): Promise<void> {
  if (!name) return;
  try {
    for (let i = 0; i < 3; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(600); }
    await page.locator('#btnYes').click({ timeout: 1000 }).catch(() => undefined);
    await page.goto(`${settings.BASE_URL}/print-template`, { waitUntil: 'domcontentloaded' });
    await page.locator('xpath=//*[normalize-space(text())="Sale Bill"]').first().click({ timeout: 30000 });
    await page.waitForTimeout(4000);
    let card = id.customCard(page, name).first();
    if (!(await card.count())) card = page.locator(id.PREDEF_AREA).locator('.card.print-thumb').filter({ hasText: name }).first();
    await card.hover();
    await card.getByRole('button', { name: /Set as\s+Default/i }).click({ timeout: 15000 });
    await page.locator('#btnYes').click({ timeout: 3000 }).catch(() => undefined);
    await page.waitForTimeout(3000);
    console.log(`  [put back] Sale Bill default design = ${name}`);
  } catch (e) {
    console.log(`  [put back] FAILED: set '${name}' as the Sale Bill default by hand (Invoice Template > Sale Bill). ${String(e).slice(0, 160)}`);
  }
}

/** Text of the editor's live preview. */
export async function editorPreview(page: Page): Promise<string> {
  return (await page.locator(`${M}#innerHTMLParent`).innerText().catch(() => '')) || '';
}

/** Click a tab of the open editor by its pane id ('#itemtable', '#company', '#footer', ...). */
export async function editorTab(app: App, pane: string): Promise<void> {
  await app.page.locator(`${M}a[href="${pane}"]`).first().click();
  await app.sleep(1.2);
}

/** Messages of the editor right now (warnings shown by the app in the last 20 s). */
export async function recentMessages(app: App): Promise<string[]> {
  return appMessages(app.page, 20000, 5);
}
