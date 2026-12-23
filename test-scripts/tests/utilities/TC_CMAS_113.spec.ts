// TC_CMAS_113: Other Tools > Link Unit UQC lists units with their UQC   (P2)
// Source: test-cases/trades/common_masters_admin.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screen: backend/knowledge/masters_admin.yaml + inventory.yaml (Utilities & Tools hub /mb/utillity-menu lists "Link Unit UQC";
//   the screen is /other/Linkuqc, title 'Link Unit UQC', columns Unit Name, UQC, Action). UQC values are shown as
//   "<code>-<description>" (Unit List: "BOX-BOX", "PCS-PIECES", tests/masters/TC_MSTR_143).
// Company: QA Billing General (sheet). Test data: none (read only, nothing is saved).
// Not destructive. Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Billing General';

/** The rows drawn in the page's grid (not in a dialog): {header text: cell text}. */
async function gridRows(app: App): Promise<Record<string, string>[]> {
  return app.page.evaluate(() => {
    const heads: Record<string, string> = {};
    document.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
      if (h.closest('ngb-modal-window')) return;
      const t = ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      if (t) heads[h.getAttribute('col-id')!] = t;
    });
    const rows: Record<string, Record<string, string>> = {};
    document.querySelectorAll('[role=row][row-index]').forEach((r) => {
      if (r.closest('ngb-modal-window') || r.closest('.ag-header')) return;
      const idx = r.getAttribute('row-index')!;
      const rec = (rows[idx] = rows[idx] || {});
      r.querySelectorAll('[col-id]').forEach((c) => {
        const id = c.getAttribute('col-id')!;
        rec[heads[id] || id] = ((c as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
      });
    });
    return Object.values(rows);
  });
}
async function headers(app: App): Promise<string[]> {
  return app.page.evaluate(() => [...document.querySelectorAll('.ag-header-cell')]
    .filter((h) => !h.closest('ngb-modal-window'))
    .map((h) => ((h as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean));
}
const col = (r: Record<string, string>, re: RegExp) => { const k = Object.keys(r).find((x) => re.test(x)); return k === undefined ? undefined : r[k]; };

test('Other Tools > Link Unit UQC lists units with their UQC',
  { tag: ['@TC_CMAS_113', '@p2', '@utilities', '@uqc'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_113', createsData: false });
  const page = app.page;
  let rows: Record<string, string>[] = [];
  await test.step('1. Log in and open the QA Billing General company', async () => {
    await app.useCompany(COMPANY);
  });
  await test.step('2. Open Utilities & Tools (Other Tools) > Link Unit UQC', async () => {
    await os.home(app);
    await app.goto('/mb/utillity-menu');
    await app.waitText('Link Unit UQC');
    await app.click('xpath=(//*[normalize-space(text())="Link Unit UQC"])[1]', { note: 'Link Unit UQC' });
    await app.sleep(4);
    expect(page.url().toLowerCase(), 'the Link Unit UQC screen (/other/Linkuqc)').toContain('/other/linkuqc');
  });
  await test.step('3. Read the window title', async () => {
    await expect(page.getByText('Link Unit UQC', { exact: true }).first(), "window titled 'Link Unit UQC'").toBeVisible();
  });
  await test.step('4. Read the grid column headers', async () => {
    const h = await headers(app);
    await app.note(`columns: ${h.join(', ')}`);
    for (const c of ['Unit Name', 'UQC', 'Action']) expect(h, `grid column ${c}`).toContain(c);
  });
  await test.step('5. Read 2-3 rows', async () => {
    rows = await gridRows(app);
    await app.screenshot('TC_CMAS_113');
    await app.note(`first rows: ${JSON.stringify(rows.slice(0, 3))}`);
    expect(rows.length, 'units are listed').toBeGreaterThanOrEqual(2);
    for (const r of rows.slice(0, 3)) {
      expect(col(r, /^Unit Name$/i), 'the row has a unit name').toBeTruthy();
      const uqc = col(r, /^UQC$/i);
      expect(uqc, 'the row has a UQC cell').toBeDefined();
      expect(uqc!, `${col(r, /^Unit Name$/i)}: UQC shown as <code>-<description>, or blank when none is linked`).toMatch(/^$|^[A-Z]{3}(-.+)?$/);
    }
  });
  await os.home(app);
});
