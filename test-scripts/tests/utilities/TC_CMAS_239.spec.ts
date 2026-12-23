// TC_CMAS_239: Excel import with a wrong template shows an error and imports nothing   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Path: careportal 296537 (Item > DropDown > Import Items > Add Bulk Upload > Item Master). Item List: Alt+I, search box
// 'Search here..' and rows col-id Product (lib/testData.ts ensureItem). The DropDown / upload controls were never
// recorded: found by their visible words; the file is given through the file chooser (or the window's file box).
// Test data the script makes itself: a LEDGER-shaped .xlsx (sheet 'Ledger', columns Ledger Name*, Group*, Opening
// Balance, Dr/Cr, Mobile, GSTIN, State, City) with two fresh names QA_LedImp_<time>_1 / _2, written as a minimal xlsx
// (stored zip) into the test's output folder.
// QUESTION: the precondition is "a filled Ledger import template"; the official ledger template was not available to
// the script, so a file with the ledger template's kind of columns is used. If the import needs the exact template
// header, download it from Ledger > Import and use that file instead.
// QUESTION: the error text for a wrong template is not documented (sheet: UNVERIFIED); the script asserts an
// error-type message (error / invalid / wrong / template / column / mismatch / format) and no success message.
// Company: QA GST Billing General (os.COMPANY, the sheet's QA Billing General).
// Not destructive when the app behaves (nothing must be imported); if items WERE created they keep the unique names.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as zlib from 'node:zlib';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const itemRow = (item: string) => `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${item}"]]`;

/** A minimal .xlsx (one sheet, inline strings) as a stored zip. */
function writeXlsx(file: string, sheet: string, rows: string[][]): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const col = (i: number) => String.fromCharCode(65 + i);
  const sheetXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'
    + rows.map((r, ri) => `<row r="${ri + 1}">` + r.map((c, ci) => `<c r="${col(ci)}${ri + 1}" t="inlineStr"><is><t>${esc(c)}</t></is></c>`).join('') + '</row>').join('')
    + '</sheetData></worksheet>';
  const files: [string, string][] = [
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
      + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
      + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
      + '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
      + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
      + `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${esc(sheet)}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
      + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'],
    ['xl/worksheets/sheet1.xml', sheetXml],
  ];
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of files) {
    const data = Buffer.from(text, 'utf8');
    const nameBuf = Buffer.from(name, 'utf8');
    const crc = zlib.crc32(data) >>> 0;
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0, 6); lh.writeUInt16LE(0, 8);
    lh.writeUInt32LE(0, 10); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(data.length, 18); lh.writeUInt32LE(data.length, 22);
    lh.writeUInt16LE(nameBuf.length, 26); lh.writeUInt16LE(0, 28);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0, 8); ch.writeUInt16LE(0, 10);
    ch.writeUInt32LE(0, 12); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(data.length, 20); ch.writeUInt32LE(data.length, 24);
    ch.writeUInt16LE(nameBuf.length, 28); ch.writeUInt16LE(0, 30); ch.writeUInt16LE(0, 32); ch.writeUInt16LE(0, 34); ch.writeUInt16LE(0, 36);
    ch.writeUInt32LE(0, 38); ch.writeUInt32LE(offset, 42);
    locals.push(lh, nameBuf, data);
    centrals.push(ch, nameBuf);
    offset += 30 + nameBuf.length + data.length;
  }
  const central = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(central.length, 12); end.writeUInt32LE(offset, 16);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.concat([...locals, central, end]));
  return file;
}

async function itemListed(app: App, name: string): Promise<boolean> {
  await app.fill('input[placeholder="Search here.."]', name, { note: `Search ${name}` });
  await app.sleep(3);
  return (await app.page.locator(itemRow(name)).count()) > 0;
}

test('Excel import with a wrong template shows an error and imports nothing',
  { tag: ['@TC_CMAS_239', '@p2', '@utilities', '@import'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_239', createsData: false });
  const page = app.page;
  const base = os.freshName('QA_LedImp');
  const names = [`${base}_1`, `${base}_2`];
  const file = writeXlsx(path.join(app.outDir, 'TC_CMAS_239_ledger_template.xlsx'), 'Ledger', [
    ['Ledger Name*', 'Group*', 'Opening Balance', 'Dr/Cr', 'Mobile', 'GSTIN', 'State', 'City'],
    [names[0], 'Sundry Debtors', '0', 'Dr', '9000000001', '', 'Uttar Pradesh', 'Noida'],
    [names[1], 'Sundry Creditors', '0', 'Cr', '9000000002', '', 'Uttar Pradesh', 'Noida'],
  ]);
  let said = '';

  await test.step("1. Open Master > Inventory Master > Item; 'Item List' opens", async () => {
    await app.useCompany(os.COMPANY);
    await os.home(app);
    await app.press('Alt+i', { note: 'Item List' });
    await app.waitText('Item List');
    await app.sleep(2);
  });

  await test.step("2. Click the DropDown button > 'Import Items'; 'Add Bulk Upload' opens", async () => {
    await app.click('xpath=(//button[contains(@class,"dropdown-toggle") or contains(translate(normalize-space(.),"DROPDOWN","dropdown"),"dropdown")])[1]', { note: 'DropDown button' });
    await app.sleep(1);
    await app.clickText('Import Items', { note: 'Import Items' });
    await app.waitText('Add Bulk Upload');
    await app.sleep(1.5);
  });

  await test.step("3. Click 'Item Master'", async () => {
    await app.clickText('Item Master', { note: 'Item Master' });
    await app.sleep(2);
  });

  await test.step('4. Upload the Ledger template file instead of the Item template', async () => {
    const chooser = page.waitForEvent('filechooser', { timeout: 8000 }).catch(() => null);
    const browse = page.locator('xpath=(//*[self::button or self::label or self::a or self::span][contains(translate(normalize-space(.),"BROWSECHOSEFILUPLAD","browsechosefilupload"),"browse") or contains(translate(normalize-space(.),"CHOSEFIL","chosefil"),"choose file")])[1]');
    if (await browse.count()) await browse.click().catch(() => undefined);
    const fc = await chooser;
    if (fc) await fc.setFiles(file);
    else await page.locator('input[type="file"]').last().setInputFiles(file);
    await app.note(`chose ${path.basename(file)} (ledger names ${names.join(', ')})`);
    await app.sleep(3);
  });

  await test.step('5. Click upload / import', async () => {
    const toasts = os.watchToasts(app);
    // the window's own texts before the click ('Download template' etc.) are not the answer: only new lines count
    const linesNow = async () => (await page.locator('ngb-modal-window:visible').allInnerTexts().catch(() => [] as string[]))
      .join('\n').split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
    const before = new Set(await linesNow());
    await app.click('xpath=(//ngb-modal-window//button[normalize-space()="Upload" or normalize-space()="Import" or normalize-space()="Submit" or contains(normalize-space(),"Upload") or contains(normalize-space(),"Import")])[last()]', { insideModal: true, note: 'Upload / Import' });
    await app.sleep(5);
    said = `${await toasts()} | ${(await linesNow()).filter((l) => !before.has(l)).join(' | ')}`.replace(/\s+/g, ' ');
  });

  await test.step('6. Read the message', async () => {
    await app.note(`message: ${said.slice(0, 500)}`);
    await app.screenshot('TC_CMAS_239_message');
    expect(said, 'import is refused with an error (wrong template / columns)').toMatch(/error|invalid|wrong|template|column|mismatch|not match|format/i);
    expect(said, 'no success message').not.toMatch(/success|imported successfully|saved successfully/i);
  });

  await test.step('7. Close and search the Item List for names from the ledger file', async () => {
    await os.home(app);
    await app.press('Alt+i', { note: 'Item List' });
    await app.waitText('Item List');
    await app.sleep(2);
    for (const n of names) expect(await itemListed(app, n), `no item is created: ${n} is not in the Item List`).toBe(false);
  });

  await os.home(app);
});
