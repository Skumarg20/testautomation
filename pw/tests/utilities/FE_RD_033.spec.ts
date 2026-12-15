// FE_RD_033: Export a designed report to Excel and CSV   (P2, Functional)
// Expected: Excel then CSV files download with the same rows as Preview
// Source: Downloads/TestCases (3).xlsx, sheet "Report Designer" (written 14-Dec-2026, not run live). Module: utilities (Report Designer)
// Company QA GST Chemist (bills this month: existing data). Precondition QA_RD_SaleDaily.
// The Excel file is read with Python openpyxl (as invoiceDesign.previewText reads a PDF with pypdf).
// TODO live: the Excel / CSV button captions or ids of the custom report window.
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import { test, expect } from '../../lib/fixtures';
import * as rd from '../../lib/reportDesignerSteps';

const billNos = (t: string) => [...new Set(t.match(/\b0{2,}\d{2,}\b/g) ?? [])].sort();

test('Designed report to Excel and CSV → Report > Report Designer > QA_RD_SaleDaily → this month → Preview → Excel downloads → CSV downloads → both hold the same bills as the Preview',
  { tag: ['@FE_RD_033', '@p2', '@utilities', '@report-designer'] }, async ({ app }) => {
  app.meta({ id: 'FE_RD_033', createsData: false });
  await rd.enterCompany(app);
  await rd.openDesigner(app);
  await rd.ensureReport(app, 'Sale', rd.SALE_REPORT);
  await rd.runFromMenu(app, rd.SALE_REPORT);
  const p = rd.thisMonth();
  await rd.setPeriod(app, p.from, p.to);
  const preview = billNos(await rd.runPreview(app));
  await app.note(`Bills in the Preview: ${preview.join(', ')}`);
  expect(preview.length, 'the preview has rows').toBeGreaterThan(0);
  await app.press('Escape');
  await app.sleep(1);

  // 2. Excel
  await app.download(rd.reportButton('Excel'), { note: 'Excel' });
  const xls = String(app.vars.download);
  expect(fs.statSync(xls).size, 'Excel file downloaded').toBeGreaterThan(0);
  const xlsText = execFileSync('python', ['-I', '-c', 'import sys,openpyxl\nwb=openpyxl.load_workbook(sys.argv[1],data_only=True)\nfor ws in wb.worksheets:\n  for r in ws.iter_rows(values_only=True): print(" | ".join("" if c is None else str(c) for c in r))', xls], { encoding: 'utf-8' });
  expect(billNos(xlsText), 'Excel holds the same bills as the Preview').toEqual(preview);

  // 3. CSV
  await app.download(rd.reportButton('CSV'), { note: 'CSV' });
  const csv = String(app.vars.download);
  expect(csv.toLowerCase(), 'a CSV file').toMatch(/\.csv$/);
  expect(billNos(fs.readFileSync(csv, 'utf-8')), 'CSV holds the same bills as the Preview').toEqual(preview);
});
