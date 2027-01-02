/**
 * Test Studio tool: the companies this MargBooks login can open (Organisation List, /user-company).
 * Signs in with the QA's own login and URL (STUDIO_RUN_CREDS / STUDIO_RUN_URL), reads every row of the list
 * (it scrolls: the grid only draws the rows in view) and writes STUDIO_DIRECT_OUT/companies.json:
 *   { companies: [names, once each - as before], rows: [{name, branch_code, parent?, branch?, id?}], has_branch_code, url }
 * 2-Jan-2027: a QA can create the same company name more than once; only the branch code is unique. So every grid row is
 * one entry of "rows", with its "<Branch caption> Code" cell (col-id BranchCode), matched to its name through the row's
 * own row-index (ag-Grid can draw one row in more than one container). The app's own reply to the list
 * (GET .../Company/List: compname, BranchCode, linkid) fills in a code the grid does not show and the company's
 * MargBooks ID (the Studio's "one run per company" lock). No Branch Code anywhere: names only, as before, and it says so.
 * Reads only: nothing is opened or changed.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { Response } from '@playwright/test';
import { test } from '../lib/fixtures';
import { settings } from '../lib/config';
import { safeWait } from '../lib/settle';
import { listRows, type GridRow } from '../lib/qaCompany';

const norm = (t: unknown) => String(t ?? '').split(/\s+/).filter(Boolean).join(' ');

type ApiRow = { name: string; code: string; id: string };
type OutRow = { name: string; branch_code: string; parent?: string; branch?: boolean; id?: string };

/** The rows of a /Company/List reply ({Data: [...]} or {Data: {list: [...]}}), like backend/ui_studio/qa_ids.py. */
function apiRows(payload: unknown): ApiRow[] {
  let rows: unknown = (payload as { Data?: unknown } | null)?.Data;
  if (rows && typeof rows === 'object' && !Array.isArray(rows)) rows = Object.values(rows).find((v) => Array.isArray(v)) ?? [];
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((r) => {
    const o = (r ?? {}) as Record<string, unknown>;
    const name = norm(o.compname);
    if (!name) return [];
    const id = norm(o.linkid);
    return [{ name, code: norm(o.BranchCode ?? o.branchcode ?? o.branchCode), id: /^\d+$/.test(id) && id !== '0' ? id : '' }];
  });
}

/** qa_company.same_company: the list may show one more word after the name ("Sharma Kirana Store Primary"). */
function sameCompany(listed: string, name: string): boolean {
  if (!listed || !name) return false;
  if (listed === name) return true;
  return listed.startsWith(name + ' ') && listed.slice(name.length).trim().split(' ').length === 1;
}

test('Studio tool: list the companies of this login', async ({ app }) => {
  const page = app.page;
  const out = process.env.STUDIO_DIRECT_OUT || path.join('test-results', 'studio');
  fs.mkdirSync(out, { recursive: true });
  const api: ApiRow[] = [];
  const onResp = async (r: Response) => {
    if (!/\/company\/list$/i.test(r.url().split('?')[0].replace(/\/+$/, ''))) return;
    try {
      api.push(...apiRows(await r.json()));
    } catch {
      /* not JSON: the grid alone */
    }
  };
  page.on('response', onResp);
  await page.goto(settings.BASE_URL + '/user-company', { waitUntil: 'domcontentloaded' });
  const cells = page.locator('[role=row] [col-id="compname"]');
  await cells.first().waitFor({ timeout: 90000 });
  // the first cell is the header ("Organisation Name"): wait for real rows
  for (const t0 = Date.now(); Date.now() - t0 < 60000 && (await cells.count()) <= 1;) await safeWait(page, 300);
  const header = norm(await cells.first().innerText().catch(() => ''));
  const seen = new Set<string>();           // names (the old list)
  const rows = new Map<string, GridRow>();  // one per grid row, by its row-index / row-id
  let still = 0;
  const viewport = page.locator('.ag-body-viewport, .ag-center-cols-viewport').first();
  for (let i = 0; i < 200 && still < 4; i++) {
    const before = seen.size + rows.size;
    for (const t of await cells.allInnerTexts()) {
      const n = norm(t);
      if (n && n !== header && !/^organi[sz]ation name$/i.test(n)) seen.add(n);
    }
    for (const r of await listRows(page)) {
      const had = rows.get(r.key);
      rows.set(r.key, had ? { ...had, ...r, code: r.code ?? had.code } : r);
    }
    still = seen.size + rows.size === before ? still + 1 : 0;
    const moved = await viewport.evaluate((e) => {
      const top = e.scrollTop;
      e.scrollBy(0, Math.max(200, e.clientHeight - 40));
      return e.scrollTop !== top;
    }).catch(() => false);
    if (!moved && i > 0) still += 1;
    await safeWait(page, 250);
  }
  page.off('response', onResp);
  const companies = [...seen].sort((a, b) => a.localeCompare(b));

  // the grid rows in their order; a branch row (level 1) belongs to the organisation row above it
  const grid = [...rows.values()].filter((r) => r.name && r.name !== header && !/^organi[sz]ation name$/i.test(r.name));
  if (grid.every((r) => r.index >= 0)) grid.sort((a, b) => a.index - b.index);
  const hasCol = grid.some((r) => r.code !== null);
  let outRows: OutRow[] = [];
  const parents: GridRow[] = [];
  for (const r of grid) {
    while (parents.length && parents[parents.length - 1].level >= r.level) parents.pop();
    const up = parents[parents.length - 1];
    const o: OutRow = { name: r.name, branch_code: r.code ?? '' };
    if (r.level > 0 && up) {
      o.parent = up.name;
      o.branch = true;
    }
    outRows.push(o);
    parents.push(r);
  }
  // the app's reply: the ID of each row, and its code when the grid has no Branch Code column
  const byCode = new Map(api.filter((a) => a.code).map((a) => [a.code.toLowerCase(), a]));
  for (const o of outRows) {
    let a = o.branch_code ? byCode.get(o.branch_code.toLowerCase()) : undefined;
    if (!a) {
      const same = api.filter((x) => sameCompany(o.name, x.name));
      const rowsNamed = outRows.filter((y) => y.name === o.name);
      if (same.length === 1 && rowsNamed.length === 1) a = same[0];
    }
    if (a) {
      if (!o.branch_code && a.code) o.branch_code = a.code;
      if (a.id) o.id = a.id;
    }
  }
  if (!outRows.length && api.length) {         // the grid rows could not be read as rows: the app's own list
    outRows = api.map((a) => ({ name: a.name, branch_code: a.code, ...(a.id ? { id: a.id } : {}) }));
  }
  const hasBranchCode = hasCol || outRows.some((o) => o.branch_code);
  if (!hasBranchCode) {
    // names only, as before: one entry per name (same-named companies cannot be told apart here)
    console.log('  [companies] the company list shows no Branch Code column: names only');
    outRows = companies.map((n) => ({ name: n, branch_code: '' }));
  }
  fs.writeFileSync(path.join(out, 'companies.json'),
    JSON.stringify({ companies, rows: outRows, has_branch_code: hasBranchCode, url: settings.BASE_URL }), 'utf-8');
  const dup = outRows.length - new Set(outRows.map((o) => o.name)).size;
  console.log(`  [companies] ${companies.length} companies for this login` + (hasBranchCode ? `, ${outRows.length} rows with their branch code` : '')
    + (dup ? ` (${dup} share a name with another: told apart by the branch code)` : ''));
});
