// FE_OS_077: Party Wise (F7), Summary (F9) and Detail (F8) views agree for the same parties   (P2, Functional)
// Expected: same party totals in all three views and the same grand total (1,500); F8 rows open the bill
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; two NEW Bill-By-Bill debtors per run (one base name + A / B so a search shows both): A bill 1,000,
// B bill 500. TODO live: ticking the two parties in the all-party list (a row checkbox assumed), and F7 / F9 / F8 column ids.
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('F7 / F9 / F8 agree → new debtors A (1,000) and B (500) → Outstanding Receivable → tick A and B → F7 party wise → F9 summary → F8 detail → same party totals and grand total 1,500 → F8 row double-click opens the bill',
  { tag: ['@FE_OS_077', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_077', createsData: true });
  await app.useCompany(os.COMPANY);
  const base = os.freshName('QA_Party_OS_077');
  const a = `${base}A`;
  const b = `${base}B`;
  const billA = await os.saleBill(app, a, 1000, { create: true });
  await os.saleBill(app, b, 500, { create: true });

  // 1. All-party list: search the base name, tick A and B
  await rs.openReport(app, 'receivable');
  await app.fill('input#SearchBox >> visible=true', base, { note: `Search ${base}` });
  await app.sleep(2.5);
  // live 22-Dec-2026 (FE_OS_077-2): the tick box is an ag-grid checkbox (no visible <input>), and the highlighted row
  // (B) was already ticked (fail_step_130) - so the grid's checkbox wrapper is clicked only when it is not ticked
  for (const p of [a, b]) {
    const row = `xpath=(//div[@role="row"][.//div[@col-id="LedgerName" and normalize-space(.)="${p}"]])[1]`;
    const box = app.page.locator(`${row}//*[contains(@class,"ag-checkbox-input-wrapper") or contains(@class,"ag-selection-checkbox")]`).first();
    const ticked = await box.evaluate((e) => !!e.closest('.ag-row')?.classList.contains('ag-row-selected')
      || !!e.querySelector('.ag-checked, [aria-checked="true"]') || e.classList.contains('ag-checked')
      || !!(e.querySelector('input') as HTMLInputElement | null)?.checked).catch(() => false);
    if (ticked) { await app.note(`${p} already ticked`); continue; }
    await app.click(`${row}//*[contains(@class,"ag-checkbox-input-wrapper") or contains(@class,"ag-selection-checkbox")]`, { note: `Tick ${p}` });
    await app.sleep(0.8);
  }
  await app.screenshot('FE_OS_077_ticked');

  // 2-4. The three views: party totals and the grand total
  const views: Record<string, Record<string, number>> = {};
  const grand: Record<string, number> = {};
  for (const [key, name] of [['F7', 'party wise'], ['F9', 'summary'], ['F8', 'detail']] as const) {
    await rs.reportKey(app, key, `${key} ${name}`);
    const g = await rs.readGrid(app);
    await app.screenshot(`FE_OS_077_${key}`);
    const per: Record<string, number> = {};
    for (const p of [a, b]) {
      const rows = g.rows.filter((r) => Object.values(r).some((v) => v.trim() === p));
      per[p] = rows.reduce((s, r) => s + os.num(r['col:Outstanding'] ?? r['col:Balance'] ?? ''), 0);
    }
    views[key] = per;
    grand[key] = os.num(await rs.footer(app));
    await app.note(`${key}: ${JSON.stringify(per)} grand ${grand[key]}`);
    await app.press('Escape', { optional: true, note: 'Back to the list' });
    await app.sleep(2);
  }
  for (const key of ['F7', 'F9', 'F8']) {
    expect(views[key][a], `${key}: A 1,000`).toBe(1000);
    expect(views[key][b], `${key}: B 500`).toBe(500);
    expect(grand[key], `${key}: grand total 1,500`).toBe(1500);
  }

  // 5. F8 row -> double-click opens the bill
  await rs.reportKey(app, 'F8', 'F8 detail');
  await app.dblclick(`xpath=(//div[@role="row"]//div[@col-id][normalize-space(.)="${billA}"])[1]`, { note: `Open bill ${billA}` });
  await app.sleep(4);
  await app.screenshot('FE_OS_077_bill');
  expect(await os.seen(app, billA), 'the sale bill opens').toBe(true);
  await os.leave(app);
});
