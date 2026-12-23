// TC_COTH_090: Upload Images dialog edits Product Name, Brand Name, Price and Category   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA GST Billing General (os.COMPANY, the sheet's QA Billing General; the Online Store is trade-independent).
// QUESTION: the store must already exist in this company; the script never creates a store - it fails at step 2 when there is none.
// Test data the script makes itself: one NEW item QA_OS090_<time> (the sheet's QA_Item_GST12), uploaded first so it is
// Mapped; the test image is a 64 x 64 JPEG made inside the script. Un-mapped again at the end.
// Price caption: the Store Setting Rate Selection is read first from Control Room > 'Store Setting' > Configure (read
// only, the Control Room is left with Don't Save). When 'Store Setting' is No the window cannot open: the default 'Rate A'
// (case_details: 'default Rate A') is expected.
// QUESTION: which list column shows the new price 111 is not documented; the check is Sale Rate or Net Rate = 111.
// Destructive: creates one item, uploads it, edits its store name / price / category / image; un-mapped at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as data from '../../lib/testData';
import * as cr from '../../lib/crUi';

// Online Store screens (NOT run live yet): selectors from backend/knowledge/e2e_specs/online-store.md (Angular source),
// backend/knowledge/extra/masters_b.yaml and utilities/TC_COTH_165: /other/onlinestore -> 'Online Store Dashboard'
// (buttons 'Switch to MargMart' / 'Switch to Online Store', 'Copy Store Link', tile 'Manage Item').
const SWITCH_TO_STORE = 'xpath=(//button[normalize-space()="Switch to Online Store"])[1]';
const SWITCH_TO_MART = 'xpath=(//button[normalize-space()="Switch to MargMart"])[1]';
const YES = 'xpath=(//ngb-modal-window//button[normalize-space()="Yes" or @id="btnYes"])[last()]';
const NO = 'xpath=(//ngb-modal-window//button[normalize-space()="No" or @id="btnNo"])[last()]';

/** Left menu 'Online Store' (route /other/onlinestore): the 'Online Store Dashboard' (the store must already exist). */
async function openStore(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/other/onlinestore', { note: "Left menu 'Online Store'" });
  await app.waitText('Online Store Dashboard', { note: "heading 'Online Store Dashboard' (not the 'CREATING ONLINE STORE' banner)" });
  await app.sleep(3);
}

/** 'Switch to Online Store' when it is shown; then the dashboard is in own Online Store mode ('Switch to MargMart'). */
async function ownStoreMode(app: App): Promise<void> {
  await app.click(SWITCH_TO_STORE, { optional: true, note: "'Switch to Online Store' (only when shown)" });
  await app.sleep(3);
  await app.assertVisible(SWITCH_TO_MART, { note: "own Online Store mode: 'Switch to MargMart' is shown" });
}

/** Text of the open windows and the toasts read so far. */
async function shownText(app: App, toasts: () => Promise<string>): Promise<string> {
  const wins = await app.page.evaluate(() => [...document.querySelectorAll('ngb-modal-window, .modal.show, .swal2-popup')]
    .filter((e) => (e as HTMLElement).getClientRects().length).map((e) => (e as HTMLElement).innerText || '').join(' | ')).catch(() => '');
  return `${await toasts()} | ${wins}`.replace(/\s+/g, ' ').trim();
}

/** Wait (at most `ms`) until a toast matching `re` was read; returns all toast text read. */
async function waitToast(app: App, toasts: () => Promise<string>, re: RegExp, ms = 10000): Promise<string> {
  for (let t = 0; t < ms; t += 500) {
    const s = await toasts();
    if (re.test(s)) return s;
    await app.page.waitForTimeout(500);
  }
  return toasts();
}

// Store 'Item List' (OnlineStoreProductList, /other/onlineStore/onlinestoreitemlist): 'Search...' box, radios
// 'All Item (n)' / 'Mapped Item (n)' / 'Un-Mapped Item (n)', a table with a select-all box in the header and a check box
// per row, buttons 'Upload Item' / 'Un-Map Item', Action column 'Edit Product' + hide (eye) link (the row's last link).
const SEARCH = 'xpath=(//input[@id="searchText" or @formcontrolname="searchText" or starts-with(@placeholder,"Search")][not(@type="hidden")])[1]';
const UPLOAD = 'xpath=(//button[normalize-space()="Upload Item"])[1]';
const UNMAP = 'xpath=(//button[normalize-space()="Un-Map Item"])[1]';
const rowX = (name: string) => `(//table//tbody/tr[.//*[normalize-space(text())="${name}"]])[1]`;
const row = (name: string) => `xpath=${rowX(name)}`;
const tick = (name: string) => `xpath=${rowX(name)}//input[@type="checkbox"]`;
const radio = (label: string) => `xpath=(//*[self::label or self::span or self::input][starts-with(normalize-space(.),"${label}")])[1]`;

/** Manage Item from the dashboard: the store 'Item List'. */
async function manageItem(app: App): Promise<void> {
  await app.clickText('Manage Item', { exact: false, note: "'Manage Item' tile on the store card" });
  await app.waitText('Item List');
  await app.sleep(3);
  if (!app.failed) expect(app.page.url(), "the 'Item List' screen (/other/onlineStore/onlinestoreitemlist)").toMatch(/onlinestoreitemlist/i);
}

async function itemList(app: App): Promise<void> {
  await openStore(app);
  await ownStoreMode(app);
  await manageItem(app);
}

type Counts = { all: number; mapped: number; unmapped: number };

/** The numbers in the radio labels (-1 when a label is not found). */
async function counts(app: App): Promise<Counts> {
  const t = (await app.page.innerText('body').catch(() => '')) || '';
  const n = (re: RegExp) => { const m = re.exec(t); return m ? Number(m[1]) : -1; };
  const c = { all: n(/All Item\s*\((\d+)\)/i), mapped: n(/(?<!Un-)Mapped Item\s*\((\d+)\)/i), unmapped: n(/Un-Mapped Item\s*\((\d+)\)/i) };
  await app.note(`radio labels: All Item (${c.all}), Mapped Item (${c.mapped}), Un-Mapped Item (${c.unmapped})`);
  return c;
}

async function filter(app: App, label: 'All Item' | 'Mapped Item' | 'Un-Mapped Item'): Promise<void> {
  await app.click(radio(label), { note: `radio '${label}'` });
  await app.sleep(3);
}

async function search(app: App, text: string): Promise<void> {
  await app.fill(SEARCH, text, { note: text ? `'Search...' = ${text}` : "clear the 'Search...' box" });
  await app.sleep(3);
}

type Table = { heads: string[]; rows: string[][] };

/** The visible item table: header texts and the cell texts of every row drawn now. */
async function readTable(app: App): Promise<Table> {
  return app.page.evaluate(() => {
    const t = [...document.querySelectorAll('table')].find((x) => (x as HTMLElement).offsetParent && /Product/.test(x.querySelector('thead')?.textContent || ''));
    if (!t) return { heads: [] as string[], rows: [] as string[][] };
    const txt = (e: Element) => ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
    const heads = [...t.querySelectorAll('thead th')].map(txt);
    const rows = [...t.querySelectorAll('tbody tr')].filter((r) => (r as HTMLElement).offsetParent && r.querySelector('td'))
      .map((r) => [...r.querySelectorAll('td')].map(txt));
    return { heads, rows };
  }).catch(() => ({ heads: [] as string[], rows: [] as string[][] }));
}

const col = (t: Table, name: string) => t.heads.findIndex((h) => h.toLowerCase() === name.toLowerCase());
const products = (t: Table) => { const i = col(t, 'Product'); return t.rows.map((r) => (i >= 0 ? r[i] ?? '' : '')); };

/** Scroll the table's scroll box (or the page) to the bottom; the next page loads (onScroll). */
async function scrollDown(app: App): Promise<void> {
  await app.page.evaluate(() => {
    const t = [...document.querySelectorAll('table')].find((x) => (x as HTMLElement).offsetParent && /Product/.test(x.querySelector('thead')?.textContent || ''));
    let el: HTMLElement | null = t ? t.parentElement : null;
    while (el && !(el.scrollHeight > el.clientHeight + 5 && /(auto|scroll)/.test(getComputedStyle(el).overflowY))) el = el.parentElement;
    const box = el || (document.scrollingElement as HTMLElement);
    box.scrollTop = box.scrollHeight;
    box.dispatchEvent(new Event('scroll'));
    window.dispatchEvent(new Event('scroll'));
  }).catch(() => undefined);
  await app.sleep(3);
}

/** Scroll until no more rows come (at most `most` scrolls); the table read at the end. */
async function loadAll(app: App, most = 80): Promise<Table> {
  let t = await readTable(app);
  for (let i = 0, same = 0; i < most && same < 2 && !app.failed; i++) {
    await scrollDown(app);
    const now = await readTable(app);
    same = now.rows.length === t.rows.length ? same + 1 : 0;
    t = now;
  }
  await app.note(`rows drawn after scrolling to the end: ${t.rows.length}`);
  return t;
}

/** Ticked row check boxes now (the header box not counted). */
async function tickedRows(app: App): Promise<number> {
  return app.page.locator('xpath=//table//tbody/tr//input[@type="checkbox"]').evaluateAll((l) => l.filter((e) => (e as HTMLInputElement).checked).length).catch(() => -1);
}

/** TEST DATA: upload `names` (all found by the search text `find`) from Un-Mapped Item: Upload Item > Yes. */
async function uploadItems(app: App, find: string, names: string[]): Promise<void> {
  await itemList(app);
  await filter(app, 'Un-Mapped Item');
  await search(app, find);
  for (const n of names) await app.click(tick(n), { note: `TEST DATA: tick ${n}` });
  const toasts = os.watchToasts(app);
  await app.click(UPLOAD, { note: "TEST DATA: 'Upload Item'" });
  await app.waitText('Do you really want to upload');
  await app.click(YES, { insideModal: true, note: 'TEST DATA: Yes, upload' });
  const said = await waitToast(app, toasts, /uploaded successfully/i);
  if (!app.failed) expect(said, `TEST DATA: ${names.join(', ')} uploaded ('Item(s) uploaded successfully')`).toMatch(/Item\(s\) uploaded successfully/i);
}

/** Clean-up: un-map `names` (found by `find`) from Mapped Item: Un-Map Item > Yes. */
async function unmapItems(app: App, find: string, names: string[]): Promise<void> {
  await itemList(app);
  await filter(app, 'Mapped Item');
  await search(app, find);
  for (const n of names) await app.click(tick(n), { note: `Clean-up: tick ${n}` });
  const toasts = os.watchToasts(app);
  await app.click(UNMAP, { note: "Clean-up: 'Un-Map Item'" });
  await app.click(YES, { insideModal: true, optional: true, note: 'Clean-up: Yes, un-map (when asked)' });
  const said = await waitToast(app, toasts, /unmapped successfully/i);
  await app.note(`clean-up un-map: ${said}`);
}

// 'Upload Images' dialog (OnlineStoreImageEdit, opened by the row's 'Edit Product' link): form fields productName,
// brandName, itemCompanyName, price (#price, its caption = the Store Setting Rate Selection), a Category select, an image
// file input with a crop box, Save. UNVERIFIED live (dialog title and Save text not seen, case refs).
const DIALOG = 'xpath=(//ngb-modal-window[.//*[@id="price"] or contains(.,"Upload Images")])[last()]';
const field = (ctl: string) => `xpath=(//ngb-modal-window//*[@formcontrolname="${ctl}"])[last()]`;
const PRICE = 'xpath=(//ngb-modal-window//*[@id="price"])[last()]';
const PRICE_CAPTION = 'xpath=(//ngb-modal-window//*[@id="price"]/ancestor::*[contains(@class,"form-group")][1]//*[contains(@class,"label") or self::label])[1]';
const CATEGORY = 'xpath=(//ngb-modal-window//*[contains(normalize-space(text()),"Category")]/following::select[1])[1]';
const FILE = 'xpath=(//ngb-modal-window//input[@type="file"])[last()]';
const CROP_OK = 'xpath=(//ngb-modal-window//button[normalize-space()="Crop" or normalize-space()="Done" or normalize-space()="Apply" or normalize-space()="OK" or normalize-space()="Ok"])[last()]';
const DIALOG_SAVE = 'xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save")])[last()]';
const editLink = (name: string) => `xpath=${rowX(name)}//*[@title="Edit Product"]`;

/** A 64 x 64 red JPEG (692 bytes), made in the test: no file on the PC is needed. */
const JPG = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCABAAEADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDGooorgPrgooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigD/9k=', 'base64');

/** The src of the item's picture in the list's Image column ('' when none). */
async function listImage(app: App, name: string): Promise<string> {
  return app.page.locator(`xpath=${rowX(name)}//img`).first().getAttribute('src', { timeout: 3000 }).then((s) => s ?? '', () => '');
}

/** The srcs of the pictures inside the open dialog (the header left out). */
async function dialogImages(app: App): Promise<string[]> {
  return app.page.locator('xpath=//ngb-modal-window//img[not(ancestor::*[contains(@class,"modal-header")])]').evaluateAll((l) =>
    l.filter((e) => (e as HTMLElement).getClientRects().length).map((e) => (e as HTMLImageElement).src)).catch(() => []);
}

async function openEdit(app: App, name: string): Promise<void> {
  await app.click(editLink(name), { note: `'Edit Product' of ${name}` });
  await app.waitText('Upload Images');
  await app.sleep(2);
}

/** Add the test JPEG in the dialog and accept the crop box (a crop button only when the cropper shows one). */
async function addImage(app: App, label: string): Promise<void> {
  if (app.failed) return;
  await app.page.locator(FILE).first().setInputFiles({ name: `${label}.jpg`, mimeType: 'image/jpeg', buffer: JPG });
  await app.note(`image ${label}.jpg chosen`);
  await app.sleep(3);
  await app.click(CROP_OK, { optional: true, insideModal: true, note: 'crop box: accept the crop (when it has a button)' });
  await app.sleep(2);
}

/** Save the dialog; returns the messages read. */
async function saveEdit(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.click(DIALOG_SAVE, { insideModal: true, note: 'Save' });
  const said = await waitToast(app, toasts, /success/i);
  await app.sleep(2);
  return said;
}

// 'Store Setting' Yes/No = select#ddl4409 (bindCode 4409, backend/config/cr_api_map.json; ControlRoomDesignData.cs:1360-1361)
const CR_ROW_SELECT = 'select#ddl4409';
const CR_CONFIGURE = 'xpath=(//select[@id="ddl4409"]/ancestor::*[.//button[normalize-space()="Configure"]][1]//button[normalize-space()="Configure"])[1]';
const RATE_SELECT = 'xpath=(//ngb-modal-window//*[normalize-space(text())="Rate Selection"]/ancestor::*[self::tr or contains(@class,"row")][1]//select)[1]';

/** Store Setting Rate Selection, read on the Control Room screen (nothing changed, left with Don't Save). */
async function rateSelection(app: App): Promise<string> {
  await cr.openControlRoom(app);
  await cr.search(app, 'Store Setting');
  let rate = 'Rate A';
  const on = app.failed ? '' : await cr.shown(app.page, CR_ROW_SELECT).catch(() => '');
  await app.note(`Control Room 'Store Setting' = ${on || '(not read)'}`);
  if (/^yes$/i.test(on)) {
    await app.click(CR_CONFIGURE, { note: "'Store Setting' > Configure" });
    await app.waitText('Rate Selection');
    if (!app.failed) rate = await cr.shown(app.page, RATE_SELECT).catch(() => '');
    await app.press('Escape', { note: "close the 'Store Setting' window" });
    await app.sleep(1.5);
  }
  await app.note(`Store Setting Rate Selection: ${rate}`);
  await app.press('Escape', { note: 'leave the Control Room' });
  await app.click(cr.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "Don't Save (nothing was changed)" });
  await app.sleep(2);
  return rate;
}

const squash = (s: string) => s.replace(/[^a-z0-9]/gi, '').toLowerCase();

test('Upload Images dialog edits Product Name, Brand Name, Price and Category',
  { tag: ['@TC_COTH_090', '@p2', '@online_store', '@store-items'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_090', createsData: true });
  const item = os.freshName('QA_OS090');
  const newName = `${item} Online`;
  let uploaded = false;
  let rate = '';
  let imgBefore = '';
  let said = '';

  try {
    await test.step('1. Log in and select the company', async () => {
      await app.useCompany(os.COMPANY);
      await data.ensureItem(app, item);
      await uploadItems(app, item, [item]);   // TEST DATA: one Mapped test item
      uploaded = true;
      rate = await rateSelection(app);
    });

    await test.step("2. Open the left menu 'Online Store' (or Sale > Online Order); wait for the heading 'Online Store Dashboard'", async () => {
      await openStore(app);
    });

    await test.step("3. If the button 'Switch to Online Store' is shown, click it (the dashboard must be in own Online Store mode, button 'Switch to MargMart' visible)", async () => {
      await ownStoreMode(app);
    });

    await test.step("4. On the store card click the tile 'Manage Item'; the 'Item List' screen opens (/other/onlineStore/onlinestoreitemlist)", async () => {
      await manageItem(app);
    });

    await test.step("5. Search QA_Item_GST12 and click the row's 'Edit Product' link (Action column)", async () => {
      await filter(app, 'All Item');
      await search(app, item);
      await app.assertVisible(row(item), { note: `${item} is listed` });
      imgBefore = await listImage(app, item);
      await app.note(`Image column before: ${imgBefore || '(no img)'}`);
      await openEdit(app, item);
    });

    await test.step("6. In the 'Upload Images' dialog change Product Name to 'QA_Item_GST12 Online'", async () => {
      await app.fill(field('productName'), newName, { insideModal: true, note: `Product Name = ${newName}` });
    });

    await test.step('7. Change Price (field id price) to 111', async () => {
      await app.fill(PRICE, '111', { insideModal: true, note: 'Price = 111' });
      if (app.failed) return;
      const caption = ((await app.page.locator(PRICE_CAPTION).first().innerText().catch(() => '')) || '').trim();
      await app.note(`price caption: '${caption}'; Store Setting Rate Selection: '${rate}'`);
      expect(squash(caption), `the price field's caption is the Store Setting Rate Selection ('${rate}')`).toContain(squash(rate));
    });

    await test.step('8. Check Brand Name and Category; pick a Category', async () => {
      if (app.failed) return;
      const brand = await app.page.locator(field('brandName')).first().inputValue().catch(() => '(not found)');
      await app.note(`Brand Name: '${brand}'`);
      await expect(app.page.locator(field('brandName')).first(), 'Brand Name is in the dialog and editable').toBeEditable();
      const opts = await app.page.locator(CATEGORY).first().evaluate((s) =>
        [...(s as HTMLSelectElement).options].map((o) => o.text.trim()).filter((t) => t && !/^(select|--)/i.test(t))).catch(() => [] as string[]);
      await app.note(`Category options: ${opts.join(' | ')}`);
      expect(opts.length, 'Category offers at least one category').toBeGreaterThan(0);
      await app.select(CATEGORY, opts[0], { insideModal: true, note: `Category = ${opts[0]}` });
    });

    await test.step('9. Add the test image and crop it in the crop box', async () => {
      await addImage(app, 'TC_COTH_090');
      if (app.failed) return;
      expect((await dialogImages(app)).length, 'the image shows in the dialog').toBeGreaterThan(0);
    });

    await test.step('10. Click Save', async () => {
      said = await saveEdit(app);
      if (app.failed) return;
      await app.note(`Save: ${said}`);
      await app.screenshot('TC_COTH_090_saved');
      expect(said, 'the dialog closes with a success message').toMatch(/success/i);
      await expect(app.page.locator(DIALOG), "the 'Upload Images' dialog is closed").toHaveCount(0);
    });

    await test.step('11. Reload the page (F5), open Manage Item and search the item', async () => {
      await app.reload();
      await app.sleep(4);
      await itemList(app);
      await filter(app, 'All Item');
      await search(app, item);   // the new name starts with the old one
      await app.assertVisible(row(newName), { note: `the row shows the new product name '${newName}'` });
      if (app.failed) return;
      const t = await readTable(app);
      const r = t.rows.find((x) => x[col(t, 'Product')] === newName) ?? [];
      const rates = ['Sale Rate', 'Net Rate'].map((h) => os.num(r[col(t, h)] ?? ''));
      await app.note(`after reload: Sale Rate / Net Rate = ${rates.join(' / ')}`);
      expect(rates, 'after reload the row shows price 111').toContain(111);
      const img = await listImage(app, newName);
      await app.note(`Image column after: ${img || '(no img)'}`);
      expect(img, 'after reload the row shows an image').not.toBe('');
      expect(img, 'after reload the row shows the new image (not the picture it had before)').not.toBe(imgBefore);
    });
  } finally {
    await app.cleanup(async () => {
      if (uploaded) await unmapItems(app, item, [/success/i.test(said) ? newName : item]);
      await os.home(app);
    });
  }
});
