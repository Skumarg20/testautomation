// TC_CACC_052: Outstanding Payable Excel export of a supplier with advance does not flip the sign   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). KB: support:cluster:balance_outstanding:balance:2 (export showed 558 Cr for an advance).
// Test data the script makes itself: a NEW supplier (Sundry Creditors, QA_Supp_CACC_052_<time>, in place of the shared
// QA_Supplier_Reg, made from the Select Party window of a purchase bill as outstandingMoreSteps.createSupplier) and a
// Receipt of 558 from it saved as Advance with no bill (om.advanceReceipt: Bill Adjustment F10 -> 'Amount will be
// transfered into Advance' Yes, as FE_OS_010). So the supplier shows 558 Dr.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA Billing General). Outstanding Payable list route
// /partymaster/outstanding-payable-report, title 'Outstanding Payable Report', balance col-id "0" (FE_OS_041, live).
// TODO live: the Excel icon of the payable list and the Dr / Cr form of the amounts in the file.
// Destructive: creates one ledger and one receipt in the QA company (kept).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as rs from '../../lib/outstandingReportSteps';

// ---------------------------------------------------------------- local helpers
type Row = Record<string, string>;

/**
 * Every row of the report grid (on the page, or in the top window), scrolled down and to the right so every row and
 * column is drawn (the grids draw only what is in view). Each row is keyed by its header text (as shown), by
 * 'col:<col-id>', and '_text' holds the whole row. Rows of a second grid (e.g. the Grand Total grid) come after.
 */
async function readAll(app: App, where: 'page' | 'modal' = 'page'): Promise<{ heads: string[]; rows: Row[] }> {
  const out = (await app.page.evaluate(async (inModal) => {
    const root: ParentNode = inModal
      ? ([...document.querySelectorAll('ngb-modal-window')].filter((e) => e.getClientRects().length).pop() || document)
      : document;
    const mine = (e: Element) => inModal || !e.closest('ngb-modal-window');
    const roots = [...root.querySelectorAll('.ag-root')];
    const heads: Record<string, string> = {};
    const rows: Record<string, Record<string, string>> = {};
    const grab = () => {
      root.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
        if (!mine(h)) return;
        const t = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
        if (t) heads[h.getAttribute('col-id')!] = t;
      });
      root.querySelectorAll('[role=row][row-index]').forEach((r) => {
        if (!mine(r) || r.closest('.ag-header')) return;
        const k = `${roots.indexOf(r.closest('.ag-root') as Element)}:${r.closest('.ag-floating-bottom, .ag-floating-top') ? 'f' : ''}${r.getAttribute('row-index')}`;
        rows[k] = rows[k] || {};
        r.querySelectorAll('[col-id]').forEach((c) => {
          const t = ((c as HTMLElement).innerText || '').trim();
          if (t) rows[k][c.getAttribute('col-id')!] = t;
        });
      });
    };
    grab();
    const vs = ([...root.querySelectorAll('.ag-body-viewport')] as HTMLElement[]).filter(mine);
    const hs = ([...root.querySelectorAll('.ag-center-cols-viewport, .ag-header-viewport, .ag-body-horizontal-scroll-viewport')] as HTMLElement[]).filter(mine);
    for (const v of vs.slice(0, 2)) {
      for (let y = 0; y <= v.scrollHeight + 300; y += 300) {
        v.scrollTop = y;
        const wide = Math.max(v.scrollWidth, ...hs.map((h) => h.scrollWidth));
        for (let x = 0; x <= wide + 500; x += 500) {
          v.scrollLeft = x;
          hs.forEach((h) => { h.scrollLeft = x; });
          await new Promise((r) => setTimeout(r, 200));
          grab();
        }
        v.scrollLeft = 0;
        hs.forEach((h) => { h.scrollLeft = 0; });
      }
      v.scrollTop = 0;
    }
    const order = (k: string) => { const [a, b] = k.split(':'); return Number(a) * 1e6 + (b.startsWith('f') ? 5e5 : 0) + Number(b.replace('f', '')); };
    return { heads, rows: Object.keys(rows).sort((a, b) => order(a) - order(b)).map((k) => rows[k]) };
  }, where === 'modal')) as { heads: Record<string, string>; rows: Record<string, string>[] };
  const rows = out.rows.filter((r) => Object.keys(r).length).map((r) => {
    const o: Row = { _text: Object.values(r).join(' | ') };
    for (const [id, v] of Object.entries(r)) {
      o[`col:${id}`] = v;
      if (out.heads[id]) o[out.heads[id]] = v;
    }
    return o;
  });
  return { heads: Object.values(out.heads), rows };
}

/** The value of the first column whose header matches `head` ('' when the row has none). */
const cell = (r: Row | undefined, head: RegExp): string => {
  if (!r) return '';
  const k = Object.keys(r).find((h) => !h.startsWith('col:') && h !== '_text' && head.test(h));
  return k ? r[k] : '';
};

/** '1,500.00 Cr' -> -1500, '1,500.00 Dr' / '1500' -> 1500, '' -> 0 */
const signed = (s: string): number => os.num(s) * (/cr/i.test(s) ? -1 : 1);

/** Is a column with this caption shown ('₹ Debit' counts as Debit, 'Voucher No.' as Voucher No)? */
const normHead = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const hasColumn = (heads: string[], name: string) => heads.some((h) => normHead(h) === normHead(name));

/** Does the text show the amount `n` (any thousands separators, 2 decimals or none)? */
const hasAmount = (text: string, n: number) => (text.replace(/,/g, '').match(/\d+(\.\d+)?/g) || []).some((x) => Math.abs(parseFloat(x) - Math.abs(n)) < 0.005);

/** Is `n` the row's Debit or Credit amount? */
const inDrCr = (r: Row | undefined, n: number) => [/debit/i, /credit/i].some((h) => Math.abs(os.num(cell(r, h)) - n) < 0.005);
/** Text of an exported file: Excel (.xlsx) and PDF through rs.fileText (openpyxl / pypdf); an HTML '.xls' (the app's
 *  usual Excel, backend/knowledge/e2e_specs/notifications-export.md) and CSV as plain text, tags removed. */
function exportText(file: string): string {
  if (!file || !fs.existsSync(file)) return '';
  const buf = fs.readFileSync(file);
  const head = buf.subarray(0, 4).toString('latin1');
  if (head.startsWith('%PDF') || head.startsWith('PK')) return rs.fileText(file);
  return buf.toString('utf-8').replace(/<\/(tr|p|h\d|div)>/gi, '\n').replace(/<\/t[dh]>/gi, ' | ').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/[ \t]+/g, ' ');
}

type Exported = { file: string; text: string; said: string; popup: boolean };

/**
 * Click the report's toolbar icon `kind` (Excel / PDF / Print) and get its result. A 'Print Configuration' window
 * (ledger-type reports, notifications-export.md) is answered with its Print button. Excel = the downloaded file; PDF /
 * Print = the PDF the app fetches (POST Common/GetReportData, shown in a new tab) or a download. Throws when nothing
 * comes. TODO live: the icon titles of this report.
 */
async function exportAs(app: App, kind: 'Excel' | 'PDF' | 'Print'): Promise<Exported> {
  const page = app.page;
  const toasts = os.watchToasts(app);
  const dir = path.join(app.outDir, 'downloads');
  fs.mkdirSync(dir, { recursive: true });
  let file = '';
  let popup = false;
  let failedReq = '';
  const onDownload = async (d: import('@playwright/test').Download) => {
    const f = path.join(dir, `${Date.now()}_${d.suggestedFilename()}`);
    await d.saveAs(f).catch(() => undefined);
    file = f;
  };
  const onResponse = async (r: import('@playwright/test').Response) => {
    if (!/GetReportData|Export|Pdf/i.test(r.url()) || r.request().method() !== 'POST') return;
    if (r.status() >= 400) { failedReq = `${r.status()} ${r.url()}`; return; }
    const body = await r.body().catch(() => null);
    if (body && body.subarray(0, 4).toString('latin1') === '%PDF') {
      const f = path.join(dir, `${Date.now()}_${kind}.pdf`);
      fs.writeFileSync(f, body);
      if (!file) file = f;
    }
  };
  const onPage = async (p: import('@playwright/test').Page) => { popup = true; await p.waitForTimeout(3000); await p.close().catch(() => undefined); };
  page.on('download', onDownload);
  page.on('response', onResponse);
  page.context().on('page', onPage);
  try {
    const icon = kind === 'Print'
      ? 'xpath=//*[(@title="Print" or @ngbtooltip="Print" or @mattooltip="Print" or contains(@class,"fa-print")) and not(ancestor::ngb-modal-window)]'
      : `xpath=//*[(normalize-space(.)="${kind}" or @title="${kind}" or @ngbtooltip="${kind}" or @mattooltip="${kind}") and (self::a or self::button or self::span or self::img or self::i) and not(ancestor::ngb-modal-window)]`;
    await app.click(icon, { note: `${kind} icon` });
    for (let t = 0; t < 120 && !file && !popup && !failedReq; t++) {
      if (await page.locator('xpath=//ngb-modal-window[contains(.,"Print Configuration")]//button[normalize-space()="Print"]').isVisible().catch(() => false)) {
        await app.click('xpath=//ngb-modal-window[contains(.,"Print Configuration")]//button[normalize-space()="Print"]', { insideModal: true, note: 'Print Configuration: Print' });
      }
      await page.waitForTimeout(500);
    }
    // a PDF tab may come a moment before its data: wait a little for the file
    for (let t = 0; t < 10 && !file && !failedReq && kind !== 'Excel'; t++) await page.waitForTimeout(500);
  } finally {
    page.off('download', onDownload);
    page.off('response', onResponse);
    page.context().off('page', onPage);
  }
  const said = `${await toasts()}${failedReq ? ` | request failed: ${failedReq}` : ''}`;
  const text = exportText(file);
  await app.note(`${kind}: file ${file || '(none)'}, new tab ${popup}, app said '${said}', text: ${text.slice(0, 400).replace(/\s+/g, ' ')}`);
  if (!file && !popup) throw new Error(`${kind}: no file and no new tab came. App said: ${said || '(nothing)'}`);
  return { file, text, said, popup };
}

/** 'Dr' / 'Cr' of an amount as written ('558.00 Dr', '558 Cr', '-558' = Cr); '' when it shows neither. */
const sideOf = (s: string, n: number): string => {
  if (/\bcr\b/i.test(s)) return 'Cr';
  if (/\bdr\b/i.test(s)) return 'Dr';
  return new RegExp(`-\\s*${Math.abs(n)}`).test(s.replace(/,/g, '')) ? 'Cr' : '';
};
// ---------------------------------------------------------------- end of local helpers

test('Outstanding Payable Excel export of a supplier with advance does not flip the sign',
  { tag: ['@TC_CACC_052', '@p2', '@reports', '@outstanding', '@export'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_052', createsData: true });
  const supplier = os.freshName('QA_Supp_CACC_052');
  const ADV = 558;
  let shown = '';
  let screen: Row[] = [];
  let text = '';

  // precondition data: a new supplier and an advance of 558 received from it
  await app.useCompany(os.COMPANY);
  await os.home(app);
  await app.press('Alt+p', { note: 'New Purchase Bill (Alt+P): its Select Party window' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await om.createSupplier(app, supplier);
  await os.home(app);
  await om.advanceReceipt(app, supplier, ADV);

  await test.step('1. Open Report > Outstanding Report > Payable > Ledger Wise', async () => {
    await os.home(app);
    await app.goto('/partymaster/outstanding-payable-report');
    await app.waitText('Outstanding Payable Report');
    await app.sleep(4);
  });

  await test.step('2. Find QA_Supplier_Reg and note the amount and Dr/Cr side on screen', async () => {
    screen = (await readAll(app)).rows.filter((r) => r['col:LedgerName'] && r['col:0']);
    const own = screen.find((r) => r['col:LedgerName'] === supplier);
    expect(own, `${supplier} is in the payable list`).toBeTruthy();
    shown = own!['col:0'];
    await app.note(`${supplier} on screen: '${shown}'`);
    await app.screenshot('TC_CACC_052_screen');
    expect(os.num(shown), `the screen shows ${ADV}`).toBe(ADV);
    expect(sideOf(shown, ADV), 'an advance received from the supplier is a Dr balance').toBe('Dr');
  });

  await test.step("3. Click the 'Excel' icon and open the downloaded file", async () => {
    const x = await exportAs(app, 'Excel');
    expect(x.file, 'the Excel file downloads').toBeTruthy();
    text = x.text;
  });

  await test.step("4. Find the supplier's row in the Excel", async () => {
    const lines = text.split('\n');
    const line = lines.find((l) => l.includes(supplier)) || '';
    await app.note(`Excel row of ${supplier}: ${line}`);
    expect(line, `the Excel has the row of ${supplier}`).toBeTruthy();
    expect(hasAmount(line, ADV), `Excel shows ${ADV}`).toBe(true);
    expect(sideOf(line, ADV), `Excel shows ${ADV} on the same side as the screen (${sideOf(shown, ADV)}); it does not flip to ${ADV} Cr`).toBe(sideOf(shown, ADV));
    // other rows: the same amount and side as on the screen
    for (const r of screen.filter((x) => x['col:LedgerName'] !== supplier)) {
      const l = lines.find((x) => x.includes(r['col:LedgerName'])) || '';
      const n = os.num(r['col:0']);
      expect(l, `the Excel has the row of ${r['col:LedgerName']}`).toBeTruthy();
      expect(hasAmount(l, n), `${r['col:LedgerName']}: same amount ${n} as the screen`).toBe(true);
      expect(sideOf(l, n), `${r['col:LedgerName']}: same side as the screen ('${r['col:0']}')`).toBe(sideOf(r['col:0'], n));
    }
  });

  await os.home(app);
});
