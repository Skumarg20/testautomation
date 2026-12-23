// TC_COTH_154: Control Room History lists setting changes by type with Excel export   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Control Room steps: lib/crUi.ts (live facts 14-Dec-2026: Settings gear > Control Room > Configure, search box,
// Esc > 'Save Changes ?' > Save > OK). Show Internet Speed = select#ddl4193 (backend/knowledge/control_room.yaml; FE_CR_002).
// 'Control Room History' is opened from the setting row's History icon (svg <title>History</title>), as FE_CR_008 does;
// live it has Today / From / To / Apply and the columns S.No, Setting Name, Date Time, Value (crUi.ts header). Its Excel
// button is the xlsx icon of FE_CR_008. The xlsx is read with a small unzip (as masters/TC_COTH_015).
// Other runs may also change Show Internet Speed today, so the script counts today's rows BEFORE its two changes and
// expects exactly two more after them (newest first: Yes, then No).
// QUESTION: the sheet says "shows two rows"; with other runs on the same day the grid can hold more - the two rows this
// test made are asserted (count +2), not a grid of exactly two.
// Company: QA GST Billing General (os.COMPANY). Setting: Show Internet Speed = Yes first (ensureSetting); it is changed
// to No and back to Yes on the screen (the sheet's steps) and the fixture puts the baseline back in any case.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as zlib from 'node:zlib';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as ui from '../../lib/crUi';
import * as os from '../../lib/outstandingSteps';

const SPEED = 'select#ddl4193';
const LABEL = 'Show Internet Speed';
const ROW = `xpath=//select[@id='ddl4193']/ancestor::div[contains(@class,'row')][1]`;
const WIN = 'app-controlroom-history';
const HISTORY_ROWS = `${WIN} table tbody tr, ${WIN} .ag-center-cols-container [role=row]`;
const EXCEL = `${WIN} [title*="xcel" i], ${WIN} img[src*="xcel" i], ${WIN} [class*="xcel" i], ${WIN} [src*="xls" i]`;

const d = new Date();
const p2 = (n: number) => String(n).padStart(2, '0');
const TODAY = new RegExp(`${p2(d.getDate())}[-/ ](${p2(d.getMonth() + 1)}|${d.toLocaleString('en', { month: 'short' })})[-/ ]${d.getFullYear()}|${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`, 'i');

/** Opens 'Control Room History' from the Show Internet Speed row, picks the type and today, Apply; returns today's rows. */
async function history(app: App): Promise<string[]> {
  await ui.search(app, 'Internet Speed');
  await app.page.locator(ROW).locator('svg:has(title:text-is("History"))').first().click();
  await app.waitText('Control Room History');
  await app.sleep(1.5);
  // 'Setting Type' / 'Select Type' = Show Internet Speed when the window offers a type drop-down
  const typeSel = app.page.locator(`${WIN} select`).filter({ has: app.page.locator(`option:text-is("${LABEL}")`) }).first();
  if (await typeSel.count()) await app.select(`xpath=(//app-controlroom-history//select[option[normalize-space()="${LABEL}"]])[1]`, LABEL, { insideModal: true, note: `Select Type = ${LABEL}` });
  await app.click(`xpath=(//app-controlroom-history//*[normalize-space()="Today"])[last()]`, { insideModal: true, note: "today's date range" });
  await app.click(`xpath=//app-controlroom-history//button[normalize-space()="Apply"]`, { insideModal: true, note: 'Apply' });
  await app.sleep(3);
  const rows = (await app.page.locator(HISTORY_ROWS).allInnerTexts()).map((r) => r.replace(/\s+/g, ' ').trim())
    .filter((r) => r.includes(LABEL) && TODAY.test(r));
  await app.note(`history rows today: ${JSON.stringify(rows)}`);
  return rows;
}

function unzip(buf: Buffer): Record<string, Buffer> {
  const out: Record<string, Buffer> = {};
  let e = buf.length - 22;
  while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) return out;
  let p = buf.readUInt32LE(e + 16);
  for (let i = 0, n = buf.readUInt16LE(e + 10); i < n; i++) {
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const skip = nameLen + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const data = buf.subarray(start, start + size);
    out[name] = method === 8 ? zlib.inflateRawSync(data) : Buffer.from(data);
    p += 46 + skip;
  }
  return out;
}

/** Rows of the downloaded .xlsx (first sheet) or CSV, each row's cells joined by ' '. */
function fileRows(file: string): string[] {
  const buf = fs.readFileSync(file);
  const xml = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  if (buf.length < 4 || buf.readUInt32LE(0) !== 0x04034b50) return buf.toString('utf8').split(/\r?\n/).filter((l) => l.trim());
  const z = unzip(buf);
  const shared = [...(z['xl/sharedStrings.xml']?.toString('utf8') ?? '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => xml(m[1]));
  const sheet = Object.keys(z).filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort()[0];
  const rows: string[] = [];
  for (const r of (z[sheet]?.toString('utf8') ?? '').matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
    const cells: string[] = [];
    for (const c of r[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const v = /<v>([\s\S]*?)<\/v>/.exec(c[2] ?? '')?.[1];
      cells.push((/t="s"/.test(c[1]) ? shared[Number(v)] ?? '' : v !== undefined ? xml(v) : xml(c[2] ?? '')).trim());
    }
    rows.push(cells.join(' '));
  }
  return rows;
}

test('Control Room History lists setting changes by type with Excel export',
  { tag: ['@TC_COTH_154', '@p3', '@utilities', '@control_room'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_154', createsData: true });
  let before: string[] = [];
  let rows: string[] = [];

  await test.step('1. Settings icon > Control Room > Configure', async () => {
    await app.useCompany(os.COMPANY);
    await app.ensureSetting(`${LABEL} = Yes`);
    await ui.openControlRoom(app);
    before = await history(app);   // today's rows before this test's changes
    await app.click('xpath=//app-controlroom-history//button[@aria-label="Close"]', { insideModal: true, note: 'Close the history' });
    await app.sleep(1);
  });

  await test.step("2. Search 'Internet Speed', change 'Show Internet Speed' Yes -> No; Esc > Save > Ok", async () => {
    await ui.search(app, 'Internet Speed');
    expect(await ui.shown(app.page, SPEED), 'Show Internet Speed is Yes before the change').toBe('Yes');
    await ui.setAndSave(app, SPEED, LABEL, 'No', 'TC_COTH_154_no');
  });

  await test.step('3. Reopen Control Room, set it back to Yes; Esc > Save > Ok', async () => {
    await ui.openControlRoom(app);
    await ui.search(app, 'Internet Speed');
    expect(await ui.shown(app.page, SPEED), 'saved as No').toBe('No');
    await ui.setAndSave(app, SPEED, LABEL, 'Yes', 'TC_COTH_154_yes');
  });

  await test.step("4-6. Open 'Control Room History'; pick 'Setting Type' / 'Select Type' = Show Internet Speed and today's date range; click 'Apply'", async () => {
    await ui.openControlRoom(app);
    rows = await history(app);
    await app.screenshot('TC_COTH_154_history');
  });

  await test.step("7. Read the grid and the 'Count'", async () => {
    if (app.failed) return;
    for (const h of ['S.No', 'Setting Name', 'Date Time', 'Value']) await app.assertText(h, { note: `grid column ${h}` });
    expect(rows.length, 'two rows for Show Internet Speed with today\'s time (this test\'s two changes)').toBe(before.length + 2);
    // newest first (FE_CR_008 live: S.No 1 is the newest): Yes (the restore) above No (the change)
    expect(rows[0], 'newest row: value Yes').toMatch(/\bYes\b/);
    expect(rows[1], 'the row before it: value No').toMatch(/\bNo\b/);
    const all = (await app.page.locator(HISTORY_ROWS).allInnerTexts()).filter((r) => r.trim() && !/No Data Found/i.test(r));
    const count = await app.page.evaluate(() => {
      const t = (document.querySelector('app-controlroom-history') as HTMLElement | null)?.innerText || '';
      const m = /Count\s*:?\s*(\d+)/i.exec(t);
      return m ? Number(m[1]) : -1;
    });
    await app.note(`Count shown: ${count}, grid rows: ${all.length}`);
    expect(count, "'Count' equals the number of rows").toBe(all.length);
  });

  await test.step("8. Click 'Excel' and open the downloaded file", async () => {
    if (app.failed) return;
    await app.download(EXCEL, { insideModal: true, note: 'Excel' });
    const file = String(app.vars.download ?? '');
    expect(file && fs.existsSync(file), 'an Excel file was downloaded').toBeTruthy();
    const lines = fileRows(file).filter((r) => r.includes(LABEL) && TODAY.test(r));
    await app.note(`Excel ${path.basename(file)}: ${JSON.stringify(lines)}`);
    expect(lines.length, 'the Excel file contains the same Show Internet Speed rows of today').toBe(rows.length);
    expect(lines[0], 'Excel: newest row Yes').toMatch(/\bYes\b/);
    expect(lines[1], 'Excel: the row before it No').toMatch(/\bNo\b/);
    await app.click('xpath=//app-controlroom-history//button[@aria-label="Close"]', { insideModal: true, note: 'Close the history' });
  });

  await os.home(app);
});
