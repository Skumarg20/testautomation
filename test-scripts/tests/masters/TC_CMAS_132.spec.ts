// TC_CMAS_132: Export the Item Price List to Excel   (P3)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Company: QA GST Billing General (the default QA company; the sheet says QA Billing General, 'any trade works').
// Price List = Yes is the QA baseline; the spec makes sure of it (the fixture puts any change back).
// Screen: app.openScreen('price_list'), ready when 'Available Stock' shows (masters/TC_CMAS_131); Export icon found by its
// title / tooltip (careportal:308771: Export icon > 'Item Price List' in Excel; KB Export = POST item/exportitemprice).
// The file is read here without an Excel library: an .xlsx is a zip of XML parts (node:zlib inflates them); the first
// worksheet's rows are compared with the grid. TODO live: the grid's item / Rate A columns are found by their headings.
// Test data: none (the grid's first 3 items are noted). Not destructive (read only; the file goes to the test's folder).
import * as fs from 'node:fs';
import * as zlib from 'node:zlib';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow } from '../../lib/safety';

const EXPORT = 'xpath=(//*[@title="Export" or @ngbtooltip="Export" or @mattooltip="Export" or @aria-label="Export" or (self::button and contains(normalize-space(.),"Export"))])[1]';

async function home(app: App): Promise<void> {
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
}

/** The XML parts of an .xlsx (zip): { 'xl/worksheets/sheet1.xml': '<...>' }. */
function unzipXml(buf: Buffer): Record<string, string> {
  const out: Record<string, string> = {};
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0) return out;
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  for (let i = 0; i < count && buf.readUInt32LE(p) === 0x02014b50; i++) {
    const method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20);
    const nlen = buf.readUInt16LE(p + 28);
    const xlen = buf.readUInt16LE(p + 30);
    const clen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nlen);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const data = buf.subarray(start, start + csize);
    if (name.endsWith('.xml')) out[name] = (method === 8 ? zlib.inflateRawSync(data) : data).toString('utf8');
    p += 46 + nlen + xlen + clen;
  }
  return out;
}

const unxml = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

/** Rows of the first worksheet as text cells. */
function sheetRows(parts: Record<string, string>): string[][] {
  const shared = [...(parts['xl/sharedStrings.xml'] ?? '').matchAll(/<si>([\s\S]*?)<\/si>/g)]
    .map((m) => unxml([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join('')));
  const sheet = Object.keys(parts).filter((n) => /^xl\/worksheets\/sheet\d*\.xml$/.test(n)).sort()[0];
  if (!sheet) return [];
  return [...parts[sheet].matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)].map((r) =>
    [...r[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)].map((c) => {
      const type = (/\bt="([^"]+)"/.exec(c[1]) || [])[1];
      const body = c[2] ?? '';
      if (type === 'inlineStr') return unxml([...body.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join(''));
      const v = (/<v>([\s\S]*?)<\/v>/.exec(body) || [])[1] ?? '';
      return type === 's' ? shared[Number(v)] ?? '' : unxml(v);
    }));
}

const num = (s: string) => parseFloat(String(s).replace(/,/g, ''));

test("Export the Item Price List to Excel → Rate Master > Price List → note 2-3 items and their Rate A → Export → 'Item Price List' Excel file → same items, rate columns and rates",
  { tag: ['@TC_CMAS_132', '@p3', '@masters', '@price-list', '@export'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_132', createsData: false });
  let t0 = 0;
  let noted: { item: string; rateA: string }[] = [];
  let rows: string[][] = [];

  await test.step('1. Open Master > Rate Master > Price List', async () => {
    await app.useCompany(os.COMPANY);
    await app.ensureSetting('Price List = Yes');
    await home(app);
    t0 = await pageNow(app.page);
    await app.openScreen('price_list');
  });

  await test.step('2. Wait for the grid to load and note 2-3 item names and their Rate A', async () => {
    await app.waitText('Available Stock');
    await app.assertVisible('xpath=//div[@role="row"][@row-index="0"][.//div[@col-id]]', { note: 'the grid has item rows' });
    noted = await app.page.evaluate(async () => {
      const heads = [...document.querySelectorAll('.ag-header-cell[col-id]')] as HTMLElement[];
      const find = (re: RegExp) => heads.find((h) => re.test((h.innerText || '').trim()))?.getAttribute('col-id') ?? null;
      const itemCol = find(/^(item|product|item name|product name)\b/i);
      let rateCol = find(/^(rate\s*-?\s*a|a\s*-?\s*rate)$/i);
      const v = document.querySelector('.ag-body-horizontal-scroll-viewport, .ag-center-cols-viewport') as HTMLElement | null;
      for (let x = 0; v && !rateCol && x <= v.scrollWidth + 600; x += 600) {
        v.scrollLeft = x; await new Promise((r) => setTimeout(r, 300));
        rateCol = [...document.querySelectorAll('.ag-header-cell[col-id]')].find((h) => /^(rate\s*-?\s*a|a\s*-?\s*rate)$/i.test(((h as HTMLElement).innerText || '').trim()))?.getAttribute('col-id') ?? null;
      }
      const out: { item: string; rateA: string }[] = [];
      for (let i = 0; i < 3 && itemCol && rateCol; i++) {
        const cell = (col: string) => [...document.querySelectorAll(`[role=row][row-index="${i}"] [col-id="${col}"]`)]
          .map((c) => ((c as HTMLElement).innerText || (c.querySelector('input') as HTMLInputElement | null)?.value || '').trim()).find(Boolean) ?? '';
        const item = cell(itemCol);
        if (item) out.push({ item, rateA: cell(rateCol) });
      }
      if (v) v.scrollLeft = 0;
      return out;
    }).catch(() => [] as { item: string; rateA: string }[]);
    await app.note(`Noted from the grid: ${JSON.stringify(noted)}`);
    if (!app.failed) expect(noted.length, '2-3 item names with their Rate A noted from the grid').toBeGreaterThanOrEqual(2);
  });

  await test.step('3. Click the Export icon', async () => {
    await app.download(EXPORT, { timeoutMs: 60000, note: 'Export' });
    const file = String(app.vars.download ?? '');
    await app.note(`Downloaded: ${file}`);
    if (!app.failed) {
      expect(file.replace(/^.*[\\/]/, '').replace(/^\d+_/, ''), "an Excel file 'Item Price List' is downloaded").toMatch(/item\s*price\s*list.*\.xlsx?$/i);
    }
  });

  await test.step('4. Open the downloaded Excel file', async () => {
    const file = String(app.vars.download ?? '');
    if (!app.failed) {
      rows = sheetRows(unzipXml(fs.readFileSync(file)));
      await app.note(`Excel rows: ${rows.length}; first rows: ${JSON.stringify(rows.slice(0, 3))}`);
      expect(rows.length, 'the file has rows (an .xlsx with a worksheet)').toBeGreaterThan(1);
    }
  });

  await test.step("5. Compare the noted items' rates with the file rows", async () => {
    if (app.failed) return;
    const head = rows.find((r) => r.some((c) => /^(rate\s*-?\s*a|a\s*-?\s*rate)$/i.test(c.trim()))) ?? [];
    const rateIdx = head.findIndex((c) => /^(rate\s*-?\s*a|a\s*-?\s*rate)$/i.test(c.trim()));
    expect(rateIdx, 'the file has the Rate A column of the grid').toBeGreaterThanOrEqual(0);
    for (const n of noted) {
      const row = rows.find((r) => r.some((c) => c.trim() === n.item));
      expect(row, `the file has the item ${n.item}`).toBeTruthy();
      expect(num(row![rateIdx] ?? ''), `${n.item}: Rate A in the file = Rate A in the grid (${n.rateA})`).toBeCloseTo(num(n.rateA), 2);
    }
    const said = (await getToasts(app.page)).filter((t) => Number(t.at) >= t0).map((t) => t.t).join(' | ');
    expect(said, 'no error message on screen').not.toMatch(/error|wrong|fail|exception/i);
    await home(app);
  });
});
