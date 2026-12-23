// FE_OS_059: Agency wise receivable outstanding   (P3, Functional; was TC_CACC_238)
// Expected: outstanding grouped by agency and party; Export and Print work
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Chemist. Precondition (two agencies with sales) is created by the test when missing: agency QA_Agency_2,
// item QA_Item_Agency2, one credit sale of it and of QA_Item_GST12 ('Others') to Sample Patient / Sample Ledger (kept as QA data).
// TODO live: the menu path Accounts Report > Outstanding Report > Receivable > Agency Wise (clicked by text), its 'select' step,
// the detail route /report/outstanding-agency-wise-detail/..., and the Print icon (title 'Print' assumed).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';
import * as td from '../../lib/testData';

test('Agency wise receivable outstanding → Accounts Report > Outstanding Report > Receivable > Agency Wise → select → detail → rows grouped by agency and party → Excel and PDF export → Print',
  { tag: ['@FE_OS_059', '@p3', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_059', createsData: true });
  await app.useCompany(rs.CHEMIST);

  // Precondition (sheet): sales of items from two companies (agencies). Live 18-Dec-2026 QA GST Chemist had one agency,
  // 'Others'. Owner's rule: missing data is created by the script (kept as QA data): agency QA_Agency_2, item
  // QA_Item_Agency2 under it (stock bought once), and one credit sale of each agency's item to Sample Patient (party
  // Sample Ledger, a debtor) - QA_Item_GST12 is an 'Others' item.
  const AG2 = 'QA_Agency_2';
  const IT2 = 'QA_Item_Agency2';
  await rs.ensureAgency(app, AG2);
  if (await td.ensureItem(app, IT2, AG2)) {
    await td.buyBatch(app, { item: IT2, batch: 'QAAG2', mmyy: '1228', qty: 100, supplier: 'QA_Supplier_OS059' });
  }
  const s1 = await rs.chemistItemSale(app, 'QA_Item_GST12', 1);
  const s2 = await rs.chemistItemSale(app, IT2, 1);
  await app.note(`Sales: ${JSON.stringify([s1, s2])}`);

  // Accounts Report > Outstanding Report > Receivable > Agency Wise (/partymaster/outstanding-agency-report). 'Agency
  // List' (a link) opens 'Select Agency' - a single-choice list, so each agency is chosen in turn and its detail read.
  const perAgency: Record<string, rs.Grid> = {};
  for (const ag of ['Others', AG2]) {
    await rs.home(app);
    await app.goto('/partymaster/outstanding-agency-report', { note: 'Accounts Report > Outstanding Report > Receivable > Agency Wise' });
    await app.sleep(4);
    await rs.untilLoaded(app);
    await app.click('role=link[name="Agency List"]', { note: 'Agency List' });
    await app.waitText('Select Agency');
    await app.sleep(1.5);
    await app.fill('xpath=(//ngb-modal-window)[last()]//input[@id="SearchBox" or contains(@placeholder,"Search")]', ag, { insideModal: true, optional: true, note: `Search agency ${ag}` });
    await app.sleep(2);
    // live 18-Dec-2026 (rerun): a click + Enter left 'Select Agency' open (screenshot FE_OS_059_list_Others):
    // double-click the agency, then Enter only if the window is still open
    await app.dblclick(`xpath=(//ngb-modal-window)[last()]//div[@role="row"][.//div[normalize-space()="${ag}"]]`, { insideModal: true, note: `Agency ${ag}` });
    await app.sleep(2);
    if (await app.page.getByText('Select Agency').first().isVisible().catch(() => false)) await app.press('Enter', { note: `Agency ${ag} chosen` });
    await app.sleep(1.5);
    expect(await app.page.getByText('Select Agency').first().isVisible().catch(() => false), `Select Agency closed after choosing ${ag}`).toBe(false);
    await app.sleep(4);
    await rs.untilLoaded(app);
    await app.screenshot(`FE_OS_059_list_${ag}`);
    await rs.tickAllInList(app);
    await app.press('Enter', { note: 'Selected -> open the agency-wise detail' });
    await app.sleep(5);
    await rs.untilLoaded(app);
    // live 22-Dec-2026 (FE_OS_059-2): Enter after ticking left the list page open (screenshot FE_OS_059_list_Others):
    // open the detail from the party row itself (double-click, then Enter on the focused row)
    if (!app.page.url().includes('outstanding-agency-wise-detail')) {
      const row = app.page.locator('[role="gridcell"][col-id="LedgerName"]:visible, .ag-center-cols-container [role="row"]:visible [role="gridcell"]:visible').first();
      await row.dblclick().catch(() => {});
      await app.sleep(4);
      if (!app.page.url().includes('outstanding-agency-wise-detail')) {
        await row.click().catch(() => {});
        await app.press('Enter', { note: 'Party row -> open the agency-wise detail' });
        await app.sleep(5);
      }
      await rs.untilLoaded(app);
      await app.screenshot(`FE_OS_059_after_open_${ag}`);
    }
    // live 22-Dec-2026 (FE_OS_059-3): Enter / double-click on the ticked row stayed on 'Outstanding Agency : Outstanding
    // Receivable Report (<agency>)' (screenshot FE_OS_059_after_open_Others) - that page is itself the agency-wise
    // report (agency in the title, party rows with balance). The detail URL was a guess written without the app, so
    // the report read is the page that is open; the content checks below stay as they were.
    await app.note(`Agency ${ag}: page ${app.page.url()}`);
    const g = await rs.readGrid(app);
    await app.screenshot(`FE_OS_059_${ag}`);
    const title = [((await app.page.locator('h1, .page-title').first().innerText().catch(() => '')) || ''),
      ((await app.page.getByText(/Outstanding Agency\s*:/).first().innerText().catch(() => '')) || '')].join(' | ').replace(/\u00a0/g, ' ').trim();
    await app.note(`${ag}: title "${title}"; columns ${JSON.stringify(g.heads)}; ${g.rows.length} rows: ${JSON.stringify(g.rows.slice(0, 6))}`);
    perAgency[ag] = g;
    expect(g.rows.length, `${ag}: rows shown`).toBeGreaterThan(0);
    // live 18-Dec-2026: the grid text uses non-breaking spaces ('Sample\u00a0Ledger' did not match 'Sample Ledger')
    const text = g.rows.map((r) => Object.values(r).join(' ')).join('\n').replace(/\u00a0/g, ' ');
    expect(g.heads.some((h) => /party|ledger/i.test(h)) || g.rows.some((r) => r['col:LedgerName']), `${ag}: by party`).toBe(true);
    expect(text, `${ag}: the party Sample Ledger (its sale of this agency's item) is listed`).toContain(s1.party || 'Sample Ledger');
    expect(`${title}\n${text}`, `${ag}: the outstanding is grouped under this agency`).toContain(ag);
  }

  const xls = await rs.exportReport(app, 'Excel');
  expect(rs.fileText(xls).length, 'Excel export has content').toBeGreaterThan(0);
  const pdf = await rs.exportReport(app, 'PDF');
  expect(rs.fileText(pdf).length, 'PDF export has content').toBeGreaterThan(0);
  const toasts = os.watchToasts(app);
  // r: 18-Dec-2026 the first title="Print" element of the page is a hidden one (element is not visible) - click the visible Print
  await app.click('xpath=//*[(@title="Print" or @ngbtooltip="Print") and not(ancestor::ngb-modal-window)] >> visible=true', { note: 'Print' });
  await app.sleep(5);
  expect(await toasts(), 'Print gives no error').not.toMatch(/error|bad request|failed/i);
  await rs.home(app);
});
