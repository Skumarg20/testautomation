/**
 * Invoice Design (Utilities & Tools > Template Management > Invoice Design, /setup/managetemplate) and
 * Invoice Template (/print-template, 'Template Customize') helpers for the FE_ID_* specs (2026-12-11).
 *
 * Every locator here was read from the live screen (books6, V. 4.3.617.b):
 *  - the gate is the 'Only For Service Provider.' window with one password box #txtdatevalidation (Enter = continue,
 *    Esc = back to /dashboard); it is asked once per browser session (sessionStorage isSessionExpired);
 *  - Manage Template: Report Type select#comptype, Report select#Txtreport ('Create New' = value -1, name box
 *    #txtNamefrom + Save), buttons #btn-Set Default, #btn-Export, #btn-Delete, Import = a[title=Import];
 *  - the designer ('Marg Books Online Designer', FastReport) is an iframe inside iframe#rep
 *    (.../WebReportDesigner/index.html): ribbon tabs a.d-tab[data-tab], Report > Save = a.menu-save, right side
 *    panel buttons a.cstn-control.data / .properties, Data tree .fr-tree-view__node__content, bands are SVG <text>.
 */
import { perLogin } from './loginFiles';
import type { Frame, Page } from '@playwright/test';
import type { App } from './app';
import * as qa from './qaCompany';
import { settings } from './config';

export const COMPANY = 'QA GST Chemist';
export const DESIGN = 'QA_ID_Sale_01';

/** The service-provider password is the current date as yyyyMMdd (never stored in a spec); MB_SP_PASSWORD overrides it. */
export function spPassword(): string {
  if (process.env.MB_SP_PASSWORD) return process.env.MB_SP_PASSWORD;
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Open the QA company. The Organisation List sometimes draws empty on the first look after sign-in
 * ('0 companies named exactly ...', seen 11-Dec-2026): the switch is tried up to 3 times before the test's own step.
 */
/** Leave Invoice Design / any open window for the Dashboard (Control Room does not open from /setup/managetemplate). */
export async function toDashboard(page: Page): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Escape').catch(() => undefined);
    await page.waitForTimeout(400);
    await page.locator('ngb-modal-window #btnYes').last().click({ timeout: 500 }).catch(() => undefined);
  }
  await page.goto(`${settings.BASE_URL}/dashboard`, { waitUntil: 'domcontentloaded' }).catch(() => undefined);
  await page.waitForTimeout(4000);
}

export async function enterCompany(app: App, name = COMPANY): Promise<void> {
  await toDashboard(app.page);
  for (let i = 1; i <= 3; i++) {
    try {
      await qa.switchCompany(app.page, name);
      break;
    } catch (e) {
      if (i === 3 || !/companies named exactly/.test(String((e as Error).message))) break;
      await app.page.goto(`${settings.BASE_URL}/dashboard`, { waitUntil: 'domcontentloaded' }).catch(() => undefined);
      await app.page.waitForTimeout(5000);
    }
  }
  await app.useCompany(name);
}

export const GATE_INPUT = '#txtdatevalidation';
export const REPORT_TYPE = 'select#comptype';
export const REPORT = 'select#Txtreport';

/** Is the 'Only For Service Provider.' window on screen? */
export async function gateShown(page: Page, timeout = 6000): Promise<boolean> {
  return page.locator(GATE_INPUT).isVisible({ timeout }).catch(() => false)
    .then(async (v) => v || page.locator(GATE_INPUT).waitFor({ state: 'visible', timeout }).then(() => true, () => false));
}

/** Open Invoice Design and pass the service-provider password when it is asked (first open of the session). */
export async function openManageTemplate(app: App): Promise<void> {
  await app.goto('/setup/managetemplate');
  if (await gateShown(app.page)) {
    await app.page.locator(GATE_INPUT).fill(spPassword());
    await app.page.locator(GATE_INPUT).press('Enter');
  }
  await app.page.locator(REPORT_TYPE).waitFor({ state: 'visible', timeout: 30000 });
  await app.sleep(2);
}

/** Report Type = Sale Bill (the first 'Sale Bill' entry, value 2). */
export async function chooseSaleBill(app: App): Promise<void> {
  await app.page.locator(REPORT_TYPE).selectOption('2');
  await app.page.waitForFunction(() => (document.querySelector('#Txtreport') as HTMLSelectElement)?.options.length > 1, null, { timeout: 30000 });
  await app.sleep(1.5);
}

export async function reportNames(page: Page): Promise<string[]> {
  return (await page.locator(`${REPORT} option`).allTextContents()).map((s) => s.trim());
}

/** The FastReport designer frame, once its ribbon is drawn. */
export async function designer(page: Page): Promise<Frame> {
  const until = Date.now() + 60000;
  while (Date.now() < until) {
    const fr = page.frames().find((f) => /WebReportDesigner/.test(f.url()));
    if (fr && (await fr.locator('a.d-tab[data-tab="report"]').isVisible().catch(() => false))) {
      await page.waitForTimeout(2500);
      return fr;
    }
    await page.waitForTimeout(1000);
  }
  throw new Error("The 'Marg Books Online Designer' window did not load within 60 s");
}

/** Choose a design in the Report list and wait for the designer. */
export async function openDesign(app: App, name: string): Promise<Frame> {
  await app.page.locator(REPORT).selectOption({ label: name });
  return designer(app.page);
}

/** Report > Save inside the designer (the designer frame is looked up again: it is replaced after 'Create New'). */
export async function saveDesign(app: App, _fr?: Frame): Promise<void> {
  for (let i = 1; ; i++) {
    const fr = await designer(app.page);
    try {
      await fr.locator('a.d-tab[data-tab="report"]').click({ timeout: 15000 });
      await fr.locator('a.menu-save').click({ timeout: 15000 });
      break;
    } catch (e) {
      if (i >= 3) throw e;
      await app.page.waitForTimeout(4000);
    }
  }
  await app.sleep(5);
}

/** Set-up only: the design must exist (Report 'Create New' > name > Save > designer > Report > Save). */
export async function ensureDesign(app: App, name: string): Promise<void> {
  if ((await reportNames(app.page)).includes(name)) return;
  await app.page.locator(REPORT).selectOption('-1');
  await app.page.locator('#txtNamefrom').fill(name);
  await app.page.locator('ngb-modal-window #btn-Save').click();
  await app.page.waitForTimeout(8000);          // the designer is loaded again for the new report
  await saveDesign(app);
  await app.page.waitForFunction((n) => [...(document.querySelector('#Txtreport') as HTMLSelectElement).options].some((o) => o.text.trim() === n), name, { timeout: 30000 });
}

const node = (fr: Frame, text: string) =>
  fr.locator('.data-pane .fr-tree-view__node__content').filter({ has: fr.locator(`span:text-is("${text}")`) }).first();

/** Data panel > Data Sources > <source>: opened so its fields can be dragged. */
export async function openDataSource(app: App, fr: Frame, source: string): Promise<void> {
  if (!(await fr.locator('.data-pane').isVisible().catch(() => false))) await fr.locator('a.cstn-control.data').click();
  await app.sleep(1.5);
  if (!(await node(fr, source).isVisible().catch(() => false))) await node(fr, 'Data Sources').locator('.fr-tree-view__node__expand').click();
  await app.sleep(1);
  if (!(await node(fr, source).locator('xpath=following-sibling::ul | ../ul').first().isVisible().catch(() => false))) {
    await node(fr, source).locator('.fr-tree-view__node__expand').click();
  }
  await app.sleep(1);
}

/** Drag one thing (a Data field node or a toolbox object) into a band, `dx` px right of the band's name. */
export async function dragIntoBand(app: App, fr: Frame, source: import('@playwright/test').Locator, band: string, dx = 600): Promise<void> {
  const page = app.page;
  const label = fr.locator('text', { hasText: new RegExp(`^${band}$`) }).first();
  await source.scrollIntoViewIfNeeded();
  const sb = await source.boundingBox();
  const lb = await label.boundingBox();
  if (!sb || !lb) throw new Error(`Cannot drag into ${band}: ${!sb ? 'the dragged object' : 'the band'} is not on screen`);
  await page.mouse.move(sb.x + Math.min(40, sb.width / 2), sb.y + sb.height / 2);
  await page.mouse.down();
  await page.mouse.move(sb.x - 100, sb.y, { steps: 8 });
  await page.mouse.move(lb.x + dx, lb.y + 5, { steps: 20 });
  await page.waitForTimeout(500);
  await page.mouse.up();
  await app.sleep(2);
}

/** Drag Data Sources > <source> > <field> into a band. */
export async function dragFieldIntoBand(app: App, fr: Frame, source: string, field: string, band: string, dx = 600): Promise<void> {
  await openDataSource(app, fr, source);
  await dragIntoBand(app, fr, node(fr, field), band, dx);
}

/** The objects of the open design, as the designer draws them (e.g. '[PartyData.Address_1]'). */
export async function designText(fr: Frame): Promise<string> {
  return fr.locator('body').innerText();
}

export interface LedgerData { address1?: string; state?: string }

/**
 * Select Party window: the party must be in the list. When it is not, it is created (user rule 11-Dec-2026: missing test
 * data is created, the test case is not changed) with the steps of the passing spec TC_ACC_067: Create/F2 > Create Ledger
 * (group Sundry Debtors) > Station Others > Address / State > Mobile > F10 > 'Record Saved Successfully'.
 */
async function findParty(app: App, party: string, ledger?: LedgerData): Promise<void> {
  const page = app.page;
  const row = page.locator(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${party}"]`).first();
  if (await row.isVisible().catch(() => false)) return;
  await page.locator('input#SearchBox').fill(party).catch(async () => { await page.keyboard.type(party, { delay: 40 }); });
  await app.sleep(2.5);
  if (await row.isVisible().catch(() => false)) return;
  if (!ledger) throw new Error(`Precondition missing: no ledger named "${party}" in the Select Party list of ${COMPANY}`);
  await app.note(`Test data: ledger ${party} is missing - creating it (${JSON.stringify(ledger)})`);
  await app.press('F2', { target: 'input#SearchBox' });
  await app.waitText('Create Ledger');
  await app.sleep(2);
  await app.fill('#txtlegername', party, { insideModal: true });
  await app.assertValue('#drpAccountGroup', 'Sundry Debtors');
  await app.click('#ddlstation', { insideModal: true });
  await app.fill('#ddlstation', 'Oth', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//*[self::li or self::button or self::a][normalize-space()="Others"]', { insideModal: true });
  if (ledger.address1) await app.fill('#txtaddress1', ledger.address1, { insideModal: true });
  if (ledger.state) {
    await app.click('#ddlStateLinkID', { insideModal: true });
    await app.press('Control+a', { target: '#ddlStateLinkID' });
    await app.fill('#ddlStateLinkID', ledger.state.slice(0, 5), { insideModal: true });
    await app.sleep(2);
    await app.click(`xpath=//*[self::li or self::button or self::a or self::span][normalize-space()="${ledger.state}"]`, { insideModal: true });
    await app.assertValue('#ddlStateLinkID', ledger.state);
  }
  await app.fill('#txtMobile', `9${String(Date.now()).slice(-9)}`, { insideModal: true });
  await app.press('F10', { target: '#txtMobile' });
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape');
  await app.waitText('Are you sure you want to close?');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
  await page.locator('input#SearchBox').fill(party);
  await app.sleep(2.5);
  if (!(await row.isVisible().catch(() => false))) throw new Error(`Ledger ${party} was saved but is not in the Select Party list`);
}

/**
 * Save one sale bill in QA GST Chemist: party, Sample Patient, 1 x QA_Item_GST12, F10, Mode Of Payment > SAVE.
 * The steps are the ones of the passing spec tests/sales/TC_038 (Babu's modification.spec.ts), unchanged.
 * It stops right after SAVE so the caller can look at the print window.
 */
export async function saveSaleBill(app: App, party: string, ledger?: LedgerData, opts: { qty?: string; rate?: string; billDiscount?: string } = {}): Promise<void> {
  // start from the Dashboard: after the designer (an iframe) Alt+H / Alt+N would go into the designer frame
  await app.goto('/dashboard');
  await app.sleep(2);
  await app.ensureSetting('Ask Party in Retail Billing #1 = Ask', { optionalEnv: true });
  await app.ensureSetting('M.R Required In Sale? = No');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+n');
  await app.waitText('Select Party');
  await app.sleep(2);
  await findParty(app, party, ledger);
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${party}"]`, { insideModal: true, note: `Pick ${party}` });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', party);
  await app.sleep(1.5);
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Item"]]//*[normalize-space()="×"]', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.sleep(2);
  await app.clickText('Sample Patient', { insideModal: true });
  await app.sleep(2);
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Space');
  await app.waitText('Select Party');
  await app.sleep(2);
  await findParty(app, party, ledger);
  await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${party}"]`, { insideModal: true, note: `Pick ${party}` });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', party);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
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
  if (opts.rate) {
    await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
    await app.fill('#txt-salePurchaseRate-0', opts.rate);
  }
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true, note: 'Loss alert (below cost): Yes' });
  if (opts.billDiscount) await app.setBillDiscount(opts.billDiscount);
  await doctorIfRequired(app);
  await app.pressUntil('F10', 'This is the total amount you need to collect');
  await app.clickText('SAVE', { insideModal: true, note: 'SAVE (unpaid: party balance)' });
}

/**
 * Doctor Name of the open chemist bill, only when the app marks it required and it is empty. On pre (1-Jan-2027,
 * FE_IT_003/008) QA GST Chemist's 'Sample Patient' has no doctor, the box showed the red mark and F10 never saved; on
 * production the patient brings the doctor, or the box is not required, and nothing is done. Takes 'Sample Doctor'
 * (the QA doctor TC_CACC_062 uses) from the Doctor List, else the list's first doctor.
 */
export async function doctorIfRequired(app: App): Promise<void> {
  const box = app.page.locator('[formcontrolname="DoctorName"]:visible').last();
  if (!(await box.isVisible().catch(() => false))) return;
  if ((await box.inputValue().catch(() => '')).trim()) return;
  if (!/\bng-invalid\b/.test(String(await box.getAttribute('class').catch(() => '')))) return;
  await app.note('Doctor Name is required and empty: taking a doctor from the Doctor List');
  await box.click({ timeout: 5000 }).catch(() => undefined);
  await app.page.keyboard.press('Space').catch(() => undefined);
  await app.waitText('Doctor List');
  await app.sleep(2);
  const M = 'xpath=(//ngb-modal-window)[last()]';
  const named = app.page.locator(`${M}//div[@role="row"][.//div[normalize-space()="Sample Doctor"]]`).first();
  const first = app.page.locator(`${M}//div[@role="row"][@row-index="0"]`).first();
  if (await named.isVisible().catch(() => false)) await named.click();
  else if (await first.isVisible().catch(() => false)) await first.click();
  else throw new Error('precondition: a doctor in the Doctor List (QA GST Chemist needs Doctor Name on its bills)');
  await app.press('Enter', { note: 'Take the doctor' });
  await app.sleep(2);
  // the focus then goes on and 'Select Item' can open; F10 does nothing inside it (FE_OS_065, 22-Dec-2026)
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Item"]]//*[normalize-space()="×"]', { optional: true, insideModal: true, note: 'Close Select Item (opened after the doctor)' });
  await app.note(`Doctor Name: ${(await box.inputValue().catch(() => '')).trim() || '(still empty)'}`);
}

/** Leave the sale bill window for the dashboard (the closing steps of TC_038). */
export async function leaveSaleBill(app: App): Promise<void> {
  for (let i = 0; i < 2; i++) {
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  }
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
}

// ------------------------------------------------------------------ print window (after a sale bill is saved)

/** The formats offered in the Print window ('Select Format', select#format). */
export async function printFormats(page: Page): Promise<string[]> {
  await page.locator('ngb-modal-window select#format').waitFor({ state: 'visible', timeout: 30000 });
  return (await page.locator('ngb-modal-window select#format option').allTextContents()).map((s) => s.trim());
}

/**
 * Print window: choose a format and press Preview; returns every text the preview shows (window text, frames,
 * and the text of a PDF preview read with pypdf).
 */
export async function previewWith(app: App, format: string): Promise<string> {
  const page = app.page;
  const offered = await printFormats(page);
  if (!offered.includes(format)) {
    throw new Error(`Select Format does not offer the designed format "${format}". Offered: ${offered.join(', ') || '(nothing)'}`);
  }
  await page.locator('ngb-modal-window select#format').selectOption({ label: format });
  await page.locator('ngb-modal-window button[title="Preview"]').click();
  await app.sleep(10);
  return previewText(page);
}

export async function previewText(page: Page): Promise<string> {
  const { execFileSync } = await import('node:child_process');
  const fs = await import('node:fs');
  const os = await import('node:os');
  const path = await import('node:path');
  const parts: string[] = [];
  for (const f of page.frames()) {
    if (f === page.mainFrame()) parts.push(await page.locator('ngb-modal-window').allInnerTexts().then((a) => a.join('\n'), () => ''));
    else if (!/chatbot|google/.test(f.url())) parts.push(await f.locator('body').innerText({ timeout: 3000 }).catch(() => ''));
  }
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
    const file = path.join(os.tmpdir(), `mb_preview_${Date.now()}.pdf`);
    fs.writeFileSync(file, Buffer.from(b64, 'base64'));
    try {
      parts.push(execFileSync('python', ['-I', '-c', 'import sys,pypdf\nr=pypdf.PdfReader(sys.argv[1])\nprint("\\n".join((p.extract_text() or "") for p in r.pages))\nprint("PDF_IMAGES=%d" % sum(len(p.images) for p in r.pages))', file], { encoding: 'utf-8' }));
    } catch { /* not a PDF */ }
    fs.rmSync(file, { force: true });
  }
  return parts.join('\n');
}

/** Close the print / preview windows. */
export async function closePrint(app: App): Promise<void> {
  for (let i = 0; i < 3; i++) {
    await app.click('ngb-modal-window #btn-Close', { optional: true, insideModal: true });
    await app.press('Escape', { optional: true });
    await app.sleep(1);
  }
}

// ------------------------------------------------------------------ Invoice Template (/print-template, Template Studio)

export const CUSTOM_AREA = 'xpath=//h4[normalize-space()="Custom Template"]/ancestor::div[contains(@class,"shadow")][1]';
export const PREDEF_AREA = 'xpath=//h4[normalize-space()="Predefined Template"]/ancestor::div[contains(@class,"shadow")][1]';

/** Utilities & Tools > Invoice Template > Sale Bill. */
export async function openSaleBillTemplates(app: App): Promise<void> {
  await app.goto('/print-template');
  await app.waitText('Template Customize');
  await app.page.locator('xpath=//*[normalize-space(text())="Sale Bill"]').first().click();
  await app.waitText('Template Customize - Sale Bill');
  await app.sleep(4);
}

export function customCard(page: Page, name: string) {
  return page.locator(CUSTOM_AREA).locator('.card.print-thumb').filter({ has: page.locator('.card-footer', { hasText: new RegExp(`^\\s*${name}\\s*$`, 'i') }) });
}

export async function customNames(page: Page): Promise<string[]> {
  return (await page.locator(CUSTOM_AREA).locator('.card.print-thumb .card-footer').allInnerTexts()).map((s) => s.trim());
}

/** The editor ('Template Studio') is open when its Title Text box shows. */
export async function waitEditor(app: App): Promise<void> {
  await app.page.locator('ngb-modal-window input[name="myTitle"]').waitFor({ state: 'visible', timeout: 60000 });
  await app.sleep(3);
}

/** Editor: type the name and Save; returns the toast / message texts seen. */
export async function saveTemplateAs(app: App, name: string): Promise<void> {
  const page = app.page;
  const box = page.locator('ngb-modal-window input[formcontrolname="name"]');
  await box.fill(name);
  await box.press('Tab');
  await app.sleep(1);
  // Save stays disabled until 'Save as Template' is ticked (ticked only when Save is disabled)
  const tick = page.locator('ngb-modal-window #savetemplate');
  const saveBtn = page.locator('ngb-modal-window .save-temp button', { hasText: 'Save' });
  if ((await saveBtn.isDisabled().catch(() => false)) && !(await tick.isChecked().catch(() => false))) {
    await page.locator('ngb-modal-window').getByText('Save as Template', { exact: true }).click().catch(async () => { await tick.check({ force: true }); });
    await app.sleep(1);
  }
  if (!(await box.inputValue()).includes(name)) { await box.fill(name); await box.press('Tab'); }
  // the page is busy for a while after Save (preview rendered to an image): the click may wait long for the page to answer
  await page.locator('ngb-modal-window .save-temp button', { hasText: 'Save' }).click({ timeout: 90000, noWaitAfter: true });
}

/** Raw Playwright (no step log), so it also runs after a failed step: Sale Bill default = a predefined template again. */
export async function restoreDefaultTemplate(page: Page, template: string): Promise<void> {
  try {
    for (let i = 0; i < 3; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(700); }
    await page.locator('#btnYes').click({ timeout: 1500 }).catch(() => undefined);
    await page.goto(`${settings.BASE_URL}/print-template`, { waitUntil: 'domcontentloaded' });
    await page.locator('xpath=//*[normalize-space(text())="Sale Bill"]').first().click({ timeout: 30000 });
    await page.waitForTimeout(4000);
    await page.locator(PREDEF_AREA).locator('.card.print-thumb').filter({ hasText: template }).getByRole('button', { name: /Set as\s+Default/i }).click({ timeout: 15000 });
    await page.locator('#btnYes').click({ timeout: 3000 }).catch(() => undefined);
    await page.waitForTimeout(3000);
    console.log(`  [put back] Sale Bill default print format = ${template}`);
  } catch (e) {
    console.log(`  [put back] FAILED: set '${template}' as the Sale Bill default by hand (Invoice Template > Sale Bill). ${String(e).slice(0, 160)}`);
  }
}

// ------------------------------------------------------------------ Control Room > Manage Invoice Layout (2026-12-11)
// The reviewer's 'we have now invoice layout option': the old Control Room 'Invoice Format' (4102) is no longer on the
// screen; Control Room row 'Manage Invoice Layout' (Configure #btn4567) opens a grid per module (Sale, Purchase, ...):
// Sub Modules | Invoice Template (#chk-ismandatory-<row>) | Invoice Designer (#chk-isattachment-<row>) | Header Name |
// Format Name (paramtemplate drop-down). F10 Save / Esc Close.

export interface LayoutRow { row: number; template: boolean; designer: boolean; format: string }

/** Control Room > search 'Layout' > Manage Invoice Layout > Configure; Modules = <module>. */
export async function openInvoiceLayout(app: App, module = 'Sale'): Promise<void> {
  const page = app.page;
  const cr = await import('./controlRoom');
  await toDashboard(page);
  await cr.openControlRoom(page);
  const sf = page.locator('#controlRoomSearchField:visible, input[placeholder*="Search"]:visible').first();
  await sf.fill('Manage Invoice Layout');
  await app.sleep(2);
  await page.locator('#btn4567').click();
  await page.locator('ngb-modal-window', { hasText: 'Manage Invoice Layout' }).waitFor({ state: 'visible', timeout: 30000 });
  await app.sleep(2);
  await page.locator('ngb-modal-window').last().locator(`xpath=.//*[normalize-space(text())="${module}"]`).first().click();
  await app.sleep(2);
}

function layoutGrid(page: Page) {
  return page.locator('ngb-modal-window', { hasText: 'Manage Invoice Layout' }).last();
}

/** One row of the open Manage Invoice Layout grid, by its Sub Module name (e.g. 'Bill'). */
export async function readLayoutRow(page: Page, sub: string): Promise<LayoutRow> {
  const g = layoutGrid(page);
  const cell = g.locator(`div[col-id="menutext"]`).filter({ hasText: new RegExp(`^\\s*${sub}\\s*$`) }).first();
  const row = Number(await cell.locator('xpath=ancestor::div[@row-index][1]').getAttribute('row-index'));
  return {
    row,
    template: await g.locator(`#chk-ismandatory-${row}`).isChecked(),
    designer: await g.locator(`#chk-isattachment-${row}`).isChecked(),
    format: await (async () => {
      const cellF = g.locator(`div[row-index="${row}"] div[col-id="formatlinkid"]`).first();
      const sel = cellF.locator('select');
      if (await sel.count()) return (await sel.evaluate((e) => (e as HTMLSelectElement).selectedOptions[0]?.text ?? '')).trim();
      return (await cellF.innerText()).replace(/[▼\s]+$/, '').trim();
    })(),
  };
}

/** Format Name drop-down of a row: open it and return the offered names (leaves it open). */
export async function layoutFormatOptions(app: App, row: number): Promise<string[]> {
  const page = app.page;
  await layoutGrid(page).locator(`div[row-index="${row}"] div[col-id="formatlinkid"]`).first().click();
  await app.sleep(2);
  const opts = page.locator('.dropdown-menu:visible li, .dropdown-menu:visible a, [role="listbox"]:visible [role="option"], ul:visible > li.list-group-item, .ng-dropdown-panel:visible .ng-option');
  return (await opts.allInnerTexts()).map((s) => s.trim()).filter(Boolean);
}

/** Set one row: engine 'designer' or 'template', and the Format Name (select#formatlinkid); then F10 Save. */
export async function setLayoutRow(app: App, sub: string, engine: 'designer' | 'template', format: string): Promise<void> {
  const page = app.page;
  const g = layoutGrid(page);
  const r = await readLayoutRow(page, sub);
  const want = engine === 'designer' ? `#chk-isattachment-${r.row}` : `#chk-ismandatory-${r.row}`;
  if (!(await g.locator(want).isChecked())) await g.locator(want).click();
  await app.sleep(1.5);
  await g.locator(`div[row-index="${r.row}"] div[col-id="formatlinkid"]`).first().click();
  await app.sleep(1.5);
  const sel = g.locator(`div[row-index="${r.row}"] select#formatlinkid`);
  // probe 11-Dec-2026: selectOption alone keeps the choice; Tab / Enter afterwards puts it back to the first option
  if (await sel.isVisible().catch(() => false)) {
    await sel.selectOption({ label: format });
    await app.sleep(2);
  }
  let now = await readLayoutRow(page, sub);
  if (now.format !== format && (await sel.isVisible().catch(() => false))) {
    // keyboard fallback: ArrowDown to the option, then click outside the grid row
    await sel.focus();
    for (let i = 0; i < 12; i++) {
      const t = await sel.evaluate((e) => (e as HTMLSelectElement).selectedOptions[0]?.text.trim());
      if (t === format) break;
      await page.keyboard.press('ArrowDown');
      await app.sleep(0.3);
    }
    await g.locator('div[col-id="menutext"]').nth(2).click();
    await app.sleep(1.5);
    now = await readLayoutRow(page, sub);
  }
  if (now.format !== format) throw new Error(`Manage Invoice Layout: ${sub} Format Name shows "${now.format}", wanted "${format}"`);
  await page.keyboard.press('F10');
  await app.sleep(4);
}

/** Read one Sale row of Manage Invoice Layout (opens and closes the window). */
export async function billLayout(app: App, sub = 'Bill'): Promise<LayoutRow> {
  await openInvoiceLayout(app, 'Sale');
  const r = await readLayoutRow(app.page, sub);
  await closeLayout(app.page);
  return r;
}

export async function closeLayout(page: Page): Promise<void> {
  for (let i = 0; i < 3 && (await page.locator('ngb-modal-window', { hasText: 'Manage Invoice Layout' }).count()); i++) {
    await page.keyboard.press('Escape');
    await page.waitForTimeout(800);
    await page.locator('#btnYes').click({ timeout: 800 }).catch(() => undefined);
  }
  for (let i = 0; i < 2; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(500); }
}

/**
 * Manage Invoice Layout > Sale > Bill = <engine> + <format>, saved; returns the row as it was, for the put-back.
 * Logged in test-scripts/.auth/invoice-layout-putback.json until it is put back (a stopped run leaves the record behind).
 */
export async function useBillLayout(app: App, engine: 'designer' | 'template', format: string): Promise<LayoutRow> {
  await openInvoiceLayout(app, 'Sale');
  const before = await readLayoutRow(app.page, 'Bill');
  const fs = await import('node:fs');
  if (!fs.existsSync(PUTBACK)) fs.writeFileSync(PUTBACK, JSON.stringify({ company: COMPANY, sub: 'Bill', ...before }, null, 1));
  await setLayoutRow(app, 'Bill', engine, format);
  await closeLayout(app.page);
  // read back after save: the choice must be stored
  await openInvoiceLayout(app, 'Sale');
  const saved = await readLayoutRow(app.page, 'Bill');
  await closeLayout(app.page);
  if (saved.format !== format || saved.designer !== (engine === 'designer')) throw new Error(`Manage Invoice Layout was not saved: Bill shows ${JSON.stringify(saved)}`);
  await app.note(`Manage Invoice Layout: Sale > Bill = ${engine === 'designer' ? 'Invoice Designer' : 'Invoice Template'} / ${format} (was ${before.designer ? 'Invoice Designer' : 'Invoice Template'} / ${before.format})`);
  return before;
}

const PUTBACK = perLogin('.auth/invoice-layout-putback.json'); // one per login (lib/loginFiles.ts)

/** Put the Bill row back as it was before the test (runs after a failed step too: raw Playwright, no step log). */
export async function putBackBillLayout(app: App): Promise<void> {
  const fs = await import('node:fs');
  if (!fs.existsSync(PUTBACK)) return;
  const was = JSON.parse(fs.readFileSync(PUTBACK, 'utf-8')) as LayoutRow & { company: string };
  const page = app.page;
  try {
    for (let i = 0; i < 3; i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(600); await page.locator('#btnYes').click({ timeout: 600 }).catch(() => undefined); }
    await page.goto(`${settings.BASE_URL}/dashboard`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(3000);
    await openInvoiceLayout(app, 'Sale');
    const now = await readLayoutRow(page, 'Bill');
    if (now.designer !== was.designer || now.format !== was.format) {
      await setLayoutRow(app, 'Bill', was.designer ? 'designer' : 'template', was.format);
    }
    const after = await readLayoutRow(page, 'Bill').catch(() => null);
    await closeLayout(page);
    fs.rmSync(PUTBACK, { force: true });
    console.log(`  [put back] Manage Invoice Layout Sale > Bill = ${was.designer ? 'Invoice Designer' : 'Invoice Template'} / ${was.format}${after ? '' : ' (not re-read)'}`);
  } catch (e) {
    console.log(`  [put back] FAILED: set Manage Invoice Layout Sale > Bill back to ${was.designer ? 'Invoice Designer' : 'Invoice Template'} / ${was.format} by hand (${String(e).slice(0, 160)}); record kept in test-scripts/${PUTBACK}`);
  }
}

// ------------------------------------------------------------------ Export / Import / delete (FE_ID_010-013)

export const EXPORT_FILE = perLogin('.auth/QA_ID_Export_01.mrg'); // one per login; FE_ID_011 exports it again when missing

/** Import (icon next to Home, input#fileType accepts .mrg): returns the message shown. */
export async function importDesign(app: App, file: string): Promise<string> {
  const page = app.page;
  const { getToasts, pageNow } = await import('./safety');
  const before = await pageNow(page);
  await page.locator('input#fileType').setInputFiles(file);
  await app.sleep(5);
  const texts = await page.locator('.toast-message, .toast-title, .swal2-popup, ngb-modal-window .content, ngb-modal-window .modal-body').allInnerTexts().catch(() => []);
  let msg = texts.join(' | ').replace(/\s+/g, ' ').trim();
  const toasts = (await getToasts(page)).filter((t) => Number(t.at) >= before).map((t) => String(t.t).trim()).filter(Boolean);
  if (toasts.length) msg = [msg, ...toasts].filter(Boolean).join(' | ');
  await page.locator('#btnYes, ngb-modal-window #btn-Close').first().click({ timeout: 1500 }).catch(() => undefined);
  await app.sleep(2);
  return msg;
}

/** Delete a design of Sale Bill when it is in the Report list (Delete > Yes). */
export async function deleteDesignIfThere(app: App, name: string): Promise<void> {
  const page = app.page;
  if (!(await page.locator(REPORT_TYPE).inputValue().then((v) => v === '2').catch(() => false))) await chooseSaleBill(app);
  if (!(await reportNames(page)).includes(name)) return;
  await openDesign(app, name);
  await page.locator('[id="btn-Delete"]').click();
  await app.waitText('Are you sure you want to delete');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(4);
  await app.goto('/dashboard');
  await openManageTemplate(app);
  await chooseSaleBill(app);
}

/** Template Studio: close (x); 'You have unsaved changes. Do you want to exit without saving?' > Yes (nothing is saved). */
export async function closeEditor(app: App): Promise<void> {
  const page = app.page;
  await page.locator('ngb-modal-window button.close').first().click();
  await app.sleep(1.5);
  if (await page.getByText('Do you want to exit without saving?').isVisible().catch(() => false)) {
    await page.locator('ngb-modal-window #btnYes').last().click();
    await app.sleep(1.5);
  }
}

/** Invoice Template > Sale Bill: delete custom cards with this name that are not the default (junk of earlier runs). */
export async function deleteCustomCards(app: App, name: string): Promise<number> {
  const page = app.page;
  let n = 0;
  for (let i = 0; i < 5; i++) {
    const card = customCard(page, name).filter({ hasNot: page.locator('.checkmark') }).first();
    if (!(await card.count())) break;
    await card.hover();
    await app.sleep(0.8);
    await card.locator('button[title="Delete"]').click({ force: true });
    await app.sleep(1.5);
    await page.locator('ngb-modal-window #btnYes').last().click();
    await app.sleep(4);
    n++;
  }
  return n;
}
