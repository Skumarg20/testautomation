// FE_RD_042: Excel / PDF export follows the template's visible columns   (P2, Integration)
// Expected: Exports contain the visible template columns in grid order (PageSize 0, all rows)
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist. Precondition QA_RD_StockCols applied on Stock Analysis (Beta) (made when missing).
// Files are read with Python (openpyxl for Excel, pypdf for PDF). TODO live: how the template is applied on the result.
import { execFileSync } from 'node:child_process';
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

const read = (file: string) => execFileSync('python', ['-I', '-c',
  'import sys\nf=sys.argv[1]\nif f.lower().endswith(".pdf"):\n  import pypdf\n  print("\\n".join((p.extract_text() or "") for p in pypdf.PdfReader(f).pages))\nelse:\n  import openpyxl\n  wb=openpyxl.load_workbook(f,data_only=True)\n  for ws in wb.worksheets:\n    for r in ws.iter_rows(values_only=True): print(" | ".join("" if c is None else str(c) for c in r))',
  file], { encoding: 'utf-8' });

test('Exports follow the template columns → Stock Analysis (Beta) with QA_RD_StockCols → grid columns → Export Excel → same columns in grid order, all rows (PageSize 0) → Export PDF → same columns in grid order',
  { tag: ['@FE_RD_042', '@p2', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_042', createsData: true });
  const page = app.page;
  await rd.enterCompany(app);
  await rd.ensureStockTemplate(app, rd.STOCK_TEMPLATE_NAME);
  await rd.openStockAnalysis(app);
  await app.select('#template, select[formcontrolname="template"]', rd.STOCK_TEMPLATE_NAME, { optional: true, note: 'Template QA_RD_StockCols' });
  await app.sleep(3);
  const grid = (await rd.reportHeaders(page)).filter((h) => !/^s\.?\s*n/i.test(h));
  await app.note(`Grid columns: ${grid.join(' | ')}`);

  const bodies: string[] = [];
  page.on('request', (r) => { if (/getitemstockreport/i.test(r.url())) bodies.push(r.postData() ?? ''); });
  for (const kind of ['Export Excel', 'Export PDF']) {
    await app.download(rd.reportButton(kind), { note: kind });
    const text = read(String(app.vars.download));
    const head = text.split('\n').find((l) => grid.slice(0, 2).every((g) => l.includes(g))) ?? '';
    await app.note(`${kind} header: ${head}`);
    const pos = grid.map((g) => head.indexOf(g));
    expect(pos.every((p) => p >= 0), `${kind} contains every visible column`).toBe(true);
    expect([...pos].sort((a, b) => a - b), `${kind} columns in grid order`).toEqual(pos);
  }
  expect(bodies.some((b) => /"PageSize"\s*:\s*0\b/i.test(b)), 'exports ask all rows (PageSize 0)').toBe(true);
});
