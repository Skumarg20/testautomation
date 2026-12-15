// FE_ID_042: Import refuses a non-.mrg file; a name like 'x.mrg.txt' passes the client check   (P3, Negative)
// Expected: the PDF is refused with 'Invalid file format. Only .mrg format supported!'; the '.mrg.txt' file is sent to
//           the server (client uses includes('.mrg')) - record the server's response; accepting it is a defect.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / Invoice Template)
// Company QA GST Chemist; Invoice Template > Sale Bill. Files written by the test: QA_design.pdf, QA_design.mrg.txt
// (plain text). 'Sent to the server' = a Reports/ImportReportTemplate request; 'accepted' = a design named 'QA_design'
// appears in the custom list after a refresh (it is then deleted).
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

test('Import file checks → Invoice Template → Sale Bill → Import QA_design.pdf → Invalid file format. Only .mrg format supported! → Import QA_design.mrg.txt → request sent → server answer recorded → not accepted as a design',
  { tag: ['@FE_ID_042', '@p3', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_042', createsData: false });
  const page = app.page;
  const pdf = ids.testFile(app, 'QA_design.pdf', 'pdf');
  const txt = ids.testFile(app, 'QA_design.mrg.txt', 'text');
  await id.enterCompany(app);
  await id.openSaleBillTemplates(app);
  const sent: string[] = [];
  let answer = '';
  const onReq = (r: import('@playwright/test').Request) => { if (/ImportReportTemplate/i.test(r.url())) sent.push(r.url()); };
  const onRes = async (r: import('@playwright/test').Response) => { if (/ImportReportTemplate/i.test(r.url())) answer = `${r.status()} ${(await r.text().catch(() => '')).slice(0, 300)}`; };
  page.on('request', onReq);
  page.on('response', onRes);

  // 1. Import > QA_design.pdf: refused on the client
  const m1 = await id.importDesign(app, pdf);
  await app.note(`PDF: "${m1}"`);
  expect(m1, 'the PDF is refused').toContain('Invalid file format. Only .mrg format supported!');
  expect(sent.length, 'the PDF is not sent').toBe(0);

  // 2. Import > QA_design.mrg.txt: sent to the server; the answer is recorded
  const m2 = await id.importDesign(app, txt);
  await app.sleep(3);
  page.off('request', onReq);
  page.off('response', onRes);
  await app.screenshot('FE_ID_042');
  await app.note(`.mrg.txt: message "${m2 || '(none)'}"; request sent ${sent.length}; server answer ${answer || '(none)'}`);
  expect(sent.length, "the '.mrg.txt' file passes the client check and is sent").toBeGreaterThan(0);
  await app.goto('/dashboard');
  await id.openSaleBillTemplates(app);
  const accepted = (await id.customNames(page)).some((n) => /^QA_design/i.test(n));
  if (accepted) await id.deleteCustomCards(app, 'QA_design').catch(() => 0);
  expect(accepted, 'the server must not accept a plain text file as a design (accepting it is a defect)').toBe(false);
});
