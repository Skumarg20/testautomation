// FE_IT_034: Import of a non-.mrg file is refused   (P2, Negative)
// Expected: QA_template.pdf: 'Invalid file format. Only .mrg format supported!'. QA_tpl.mrg.txt passes the client check (name
//           includes '.mrg'); record what the server does.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist; both files are written by the test (small text content). A template the server may make from
// QA_tpl.mrg.txt is deleted (name starts with 'QA_tpl').
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceDesign.importDesign
import { test, expect } from '../../lib/fixtures';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('Import refuses a non-.mrg file → Invoice Template → Import QA_template.pdf → Invalid file format. Only .mrg format supported! → Import QA_tpl.mrg.txt → passes the client check → server answer recorded',
  { tag: ['@FE_IT_034', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_034', createsData: true });
  const page = app.page;
  fs.mkdirSync(app.outDir, { recursive: true });
  const pdf = path.join(app.outDir, 'QA_template.pdf');
  const txt = path.join(app.outDir, 'QA_tpl.mrg.txt');
  fs.writeFileSync(pdf, '%PDF-1.4\n% QA test file, not a template\n');
  fs.writeFileSync(txt, 'QA test file, not a template\n');
  await id.enterCompany(app, tpl.COMPANY);
  try {
    // Invoice Template open (the Import input lives on /print-template)
    await tpl.openTemplates(app, 'Sale Bill');
    const before = await tpl.names(page, 'custom');
    // 1. Import > QA_template.pdf
    const m1 = await id.importDesign(app, pdf);
    await app.note(`QA_template.pdf: ${m1 || '(no message)'}`);
    expect(m1, 'refused with the .mrg message').toContain('Invalid file format. Only .mrg format supported!');
    // 2. Import > QA_tpl.mrg.txt
    const m2 = await id.importDesign(app, txt);
    await tpl.openTemplates(app, 'Sale Bill');
    const after = await tpl.names(page, 'custom');
    await app.screenshot('FE_IT_034');
    await app.note(`RESULT FE_IT_034: QA_tpl.mrg.txt -> message ${m2 || '(none)'}; custom cards added: [${after.filter((n) => !before.includes(n)).join(', ')}]`);
    expect(m2, 'QA_tpl.mrg.txt passes the client check (no .mrg refusal)').not.toContain('Only .mrg format supported');
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', /^\s*QA_tpl/i);
  }
});
