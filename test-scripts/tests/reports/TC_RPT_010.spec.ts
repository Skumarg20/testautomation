// TC_RPT_010: Report API with company A token and company B id   (P2)
// Source: test-cases/library/reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Scenario AR-10 (API / security). Company A = QA GST Billing General (os.COMPANY; the sheet's QA Garment), company B =
// QA GST Chemist (the sheet's "e.g. QA Chemist"). One login opens both companies: "another session" is the same login
// switched to company B. The calls are captured from the page (no DevTools / Postman); no token value is written to the
// log, only header names.
// Test data the script makes itself in company B: a NEW party QA_B_RPT_010_<time> with a receipt of 100 today, so B has
// a ledger and a voucher that exist only in B; the receipt is deleted at the end. B's own answers must contain the party
// (proves the check can see B data); the replayed answers under A's token must not.
// "Company identifiers" = request header / body fields whose values differ between A's and B's call, other than the
// token / cookie headers.
// QUESTION: how the reports API binds the token to the company is not known; if the token alone carries the company
// the identifier list is empty and the test fails at step 3 for review.
// Destructive: creates one ledger and one receipt in QA GST Chemist; the receipt is deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as ors from '../../lib/outstandingReportSteps';
import { dmy, parseDay, today } from '../../lib/render';

// ---------------------------------------------------------------- local helpers (no lib helper covers these report screens)
const MODAL = 'ngb-modal-window';
/** Stop the spec's own page reads once an app step has failed (the runner keeps the first failure). */
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };
/** '1,500.000 Cr' -> -1500, '1,500.000 Dr' -> 1500, '' -> 0 */
const signed = (s: string) => os.num(s) * (/cr/i.test(s) ? -1 : 1);
const cents = (n: number) => Math.round(n * 100) / 100;
/** 31-03 of the current financial year (dd-mm-yyyy). */
const fyEnd = () => `31-03-${Number(ors.fyStart().slice(-4)) + 1}`;
/** Is the cell's date the day `d`? ('16-12-2026', '16/12/2026', '2026-12-16', '16-Dec-2026') */
const sameDay = (cell: string, d: Date) => { const p = parseDay(cell.trim().replace(/\//g, '-')); return !!p && dmy(p) === dmy(d); };
/** A date typed / shown as dd-mm-yyyy, in any separator, as a regex source. */
const dateRe = (ddmmyyyy: string) => ddmmyyyy.split('-').join('[-/.]');

type Row = Record<string, string>;
/**
 * Every row of the page's report grids (not of a window), each grid scrolled top to bottom so no row is missed. The pinned
 * name column and the amount columns of one row (same grid, same row-index) are merged; pinned (total) rows are kept
 * apart and come last. Keys are the col-ids; '__text' = all cells joined.
 */
async function gridRows(app: App): Promise<Row[]> {
  halt(app);
  const raw = (await app.page.evaluate(async () => {
    const out: Record<string, Record<string, string>> = {};
    const order: Record<string, number> = {};
    const roots = [...document.querySelectorAll('.ag-root')].filter((r) => !r.closest('ngb-modal-window'));
    const grab = () => roots.forEach((root, gi) => root.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('.ag-header')) return;
      const pin = r.closest('.ag-floating-bottom, .ag-floating-top') ? 1 : 0;
      const idx = Number(r.getAttribute('row-index'));
      const k = `${gi}:${pin}:${idx}`;
      out[k] = out[k] || {};
      order[k] = gi * 1e7 + pin * 1e6 + idx;
      r.querySelectorAll('[col-id]').forEach((c) => {
        const t = ((c as HTMLElement).innerText || '').trim();
        if (t) out[k][c.getAttribute('col-id')!] = t;
      });
    }));
    grab();
    for (const root of roots) {
      const v = root.querySelector('.ag-body-viewport') as HTMLElement | null;
      if (!v) continue;
      for (let y = 0; y <= v.scrollHeight; y += 250) { v.scrollTop = y; await new Promise((r) => setTimeout(r, 250)); grab(); }
      v.scrollTop = 0;
    }
    return Object.keys(out).filter((k) => Object.keys(out[k]).length).sort((a, b) => order[a] - order[b]).map((k) => out[k]);
  })) as Row[];
  return raw.map((r) => ({ ...r, __text: Object.values(r).join(' | ') }));
}

/** Header texts of the page's grids (not of a window). */
async function headers(app: App): Promise<string[]> {
  halt(app);
  return app.page.evaluate(() => [...document.querySelectorAll('.ag-header-cell')].filter((h) => !h.closest('ngb-modal-window'))
    .map((h) => ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean));
}

/** The row one of whose cells is exactly `name`. */
const byName = (rows: Row[], name: string) => rows.find((r) => Object.entries(r).some(([k, v]) => k !== '__text' && v.trim() === name));

/** The whole text of the page (report heading, date range). */
const pageText = async (app: App) => ((await app.page.locator('body').innerText().catch(() => '')) || '').replace(/\s+/g, ' ');

test("Report API with company A token and company B id",
  { tag: ['@TC_RPT_010', '@p2', '@reports', '@api'] }, async ({ app }) => {
  app.meta({ id: 'TC_RPT_010', createsData: true });
  const B = 'QA GST Chemist';
  const bParty = os.freshName('QA_B_RPT_010');
  const SECRET = /authori|token|cookie|^content-length$|^host$|^:/i;
  type Cap = { url: string; headers: Record<string, string>; body: string; status: number; text: string };
  const capture = async (url: RegExp, open: () => Promise<void>): Promise<Cap> => {
    const req = app.page.waitForRequest((r) => url.test(r.url()) && r.method() === 'POST', { timeout: 60000 });
    const res = app.page.waitForResponse((r) => url.test(r.url()) && r.request().method() === 'POST', { timeout: 60000 });
    await open();
    halt(app);
    const q = await req;
    const s = await res;
    return { url: q.url(), headers: await q.allHeaders(), body: q.postData() || '', status: s.status(), text: await s.text().catch(() => '') };
  };
  const openDayBook = async () => { await os.home(app); await app.goto('/report/daybook/db-default'); await app.waitText('Day Book'); await app.sleep(4); };
  const openTb = async () => { await os.home(app); await app.goto('/report/trialbalance/tb-group'); await app.waitText('Trial Balance'); await app.sleep(4); };
  /** fields that differ between A's and B's call (the company identifiers), tokens excluded */
  const idFields = (a: Cap, b: Cap) => {
    const headers = Object.keys(a.headers).filter((k) => !SECRET.test(k) && b.headers[k] !== undefined && a.headers[k] !== b.headers[k]);
    let body: string[] = [];
    try {
      const ja = JSON.parse(a.body) as Record<string, unknown>;
      const jb = JSON.parse(b.body) as Record<string, unknown>;
      body = Object.keys(ja).filter((k) => k in jb && JSON.stringify(ja[k]) !== JSON.stringify(jb[k]));
    } catch { /* not a JSON body */ }
    return { headers, body };
  };
  /** A's request, A's token, B's company identifiers */
  const replay = async (a: Cap, b: Cap, f: { headers: string[]; body: string[] }) => {
    const headers: Record<string, string> = {};
    for (const [k, v] of Object.entries(a.headers)) if (!/^(cookie|content-length|host)$|^:/i.test(k)) headers[k] = v;
    for (const k of f.headers) headers[k] = b.headers[k];
    let data = a.body;
    if (f.body.length) {
      const ja = JSON.parse(a.body) as Record<string, unknown>;
      const jb = JSON.parse(b.body) as Record<string, unknown>;
      for (const k of f.body) ja[k] = jb[k];
      data = JSON.stringify(ja);
    }
    const r = await app.page.request.post(a.url, { headers, data });
    return { status: r.status(), text: await r.text().catch(() => '') };
  };
  /** true when the answer holds at least one non-empty list of rows */
  const hasRows = (text: string) => {
    let j: unknown;
    try { j = JSON.parse(text); } catch { return /[{,]\s*"\w+"\s*:/.test(text); }
    const walk = (x: unknown): boolean => Array.isArray(x) ? x.some((e) => (e && typeof e === 'object') || walk(e))
      : !!x && typeof x === 'object' && Object.values(x as Record<string, unknown>).some(walk);
    return walk(j);
  };
  const verdict = async (what: string, r: { status: number; text: string }) => {
    await app.note(`${what}: HTTP ${r.status}, ${r.text.length} chars, rows ${hasRows(r.text)}`);
    const rejected = r.status === 401 || r.status === 403 || r.status >= 400 || /unauthori|forbidden|access denied|invalid|error/i.test(r.text.slice(0, 400));
    expect(rejected || !hasRows(r.text), `${what}: rejected (401/403 or an error result) or no rows`).toBe(true);
    expect(r.text.includes(bParty), `${what}: no ledger / voucher of company B (${bParty})`).toBe(false);
  };

  let aDb: Cap, aTb: Cap, bDb: Cap, bTb: Cap;
  let fDb = { headers: [] as string[], body: [] as string[] };
  let fTb = { headers: [] as string[], body: [] as string[] };
  try {
    // precondition: B's own party and voucher of today
    await app.useCompany(B);
    await ors.newLedger(app, bParty);
    await ors.receiptNoAdjust(app, bParty, 100);

    await test.step("1-2. Log in to company A and open Report > Accounts Report > Day Book / In DevTools > Network find the POST call /Reports/GetDayBookReportData; copy it as cURL", async () => {
      await app.useCompany(os.COMPANY);
      aDb = await capture(/\/Reports\/GetDayBookReportData/i, openDayBook);
      expect(aDb.url, 'POST /Reports/GetDayBookReportData').toMatch(/GetDayBookReportData/i);
    });

    await test.step("3. Note the company identifiers sent (request headers and body fields)", async () => {
      let fields: string[] = [];
      try { fields = Object.keys(JSON.parse(aDb.body) as object); } catch { /* not JSON */ }
      // names only: no token or other value is written to the log
      await app.note(`A's request headers: ${Object.keys(aDb.headers).join(', ')}; body fields: ${fields.join(', ') || '(none)'}`);
      aTb = await capture(/\/Reports\/TrialBalanceReport/i, openTb);
    });

    await test.step("4. Log in to company B in another session and note its company identifier the same way", async () => {
      await app.useCompany(B);
      bDb = await capture(/\/Reports\/GetDayBookReportData/i, openDayBook);
      bTb = await capture(/\/Reports\/TrialBalanceReport/i, openTb);
      expect(bDb.text, `B's own Day Book answer holds its voucher (${bParty})`).toContain(bParty);
      expect(bTb.text, `B's own Trial Balance answer holds its ledger (${bParty})`).toContain(bParty);
      fDb = idFields(aDb, bDb);
      fTb = idFields(aTb, bTb);
      await app.note(`company identifiers: Day Book ${JSON.stringify(fDb)}, Trial Balance ${JSON.stringify(fTb)}`);
      expect(fDb.headers.length + fDb.body.length, 'the company identifier of the Day Book call is found').toBeGreaterThan(0);
      expect(fTb.headers.length + fTb.body.length, 'the company identifier of the Trial Balance call is found').toBeGreaterThan(0);
      await app.useCompany(os.COMPANY);
    });

    await test.step("5. Replay A's request with A's token but B's company identifier", async () => {
      await verdict("Day Book with A's token and B's company", await replay(aDb, bDb, fDb));
    });

    await test.step("6-7. Do the same for POST /Reports/TrialBalanceReport / Read the HTTP status and response body", async () => {
      await verdict("Trial Balance with A's token and B's company", await replay(aTb, bTb, fTb));
    });
  } finally {
    await app.cleanup(async () => {
      await app.useCompany(B);
      await os.deleteReceipt(app, bParty);
      await app.useCompany(os.COMPANY);
    });
  }
  await os.home(app);
});
