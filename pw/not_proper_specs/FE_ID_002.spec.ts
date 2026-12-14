// FE_ID_002: Create a new Sale Bill invoice design from 'Create New', add variables (data fields) and open it in Marg Online Designer
// Source: Downloads/invoice_design_2_reviewed.xlsx - reviewer: "Not proper - Varaible adding steps missing": the variable
//         (data field) steps are added here: Data > Data Sources > CompanyData / PartyData / HeaderData / FooterData fields
//         dragged into the bands, as in the reviewer's corrected steps of FE_ID_003-005.
// Module: utilities (Invoice Designer)   Priority: p1   Type: Functional
// Preconditions: Invoice Design password passed; QA company (QA GST Chemist)
// Test data: Report Type 'Sale Bill'; new report name QA_ID_Sale_01 (an old QA_ID_Sale_01 of an earlier run is deleted first)
// Expected: the Report list starts with 'Create New'; it opens the name window; after Save the Marg Online Designer opens
//           for the new report; the variables are on the design; after Report > Save QA_ID_Sale_01 is listed under Sale Bill
//           and opens again with its variables.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';

const VARS: [string, string, string][] = [
  ['CompanyData', 'Name', 'ReportTitle1'],
  ['PartyData', 'Name', 'ReportTitle1'],
  ['HeaderData', 'Invoice_No', 'ReportTitle1'],
  ['FooterData', 'Grand_Total', 'ReportSummary1'],
];

test('Create a Sale Bill invoice design → Invoice Design → Report Type Sale Bill → Report list starts with Create New → name QA_ID_Sale_01 → Save → Marg Online Designer → add variables CompanyData.Name, PartyData.Name, HeaderData.Invoice_No, FooterData.Grand_Total → Report > Save → listed under Sale Bill',
  { tag: ['@FE_ID_002', '@p1', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_002', createsData: true });
  const page = app.page;
  await id.enterCompany(app);

  // 1. Utilities & Tools > Invoice Design > password > Manage Template
  await id.openManageTemplate(app);
  // 2. Report Type = Sale Bill
  await id.chooseSaleBill(app);
  // set-up: a QA_ID_Sale_01 left by an earlier run is deleted so the case starts clean
  if ((await id.reportNames(page)).includes(id.DESIGN)) {
    await id.openDesign(app, id.DESIGN);
    await page.locator('[id="btn-Delete"]').click();
    await app.waitText('Are you sure you want to delete');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(4);
    await app.goto('/dashboard');
    await id.openManageTemplate(app);
    await id.chooseSaleBill(app);
  }

  // 3. The Report list starts with 'Create New'
  const names = await id.reportNames(page);
  expect(names.filter((n) => !/select/i.test(n))[0], "'Create New' is the first entry").toBe('Create New');

  // 4. Create New > name > Save
  await page.locator(id.REPORT).selectOption('-1');
  await app.waitText('Report Name');
  await page.locator('#txtNamefrom').fill(id.DESIGN);
  await page.locator('ngb-modal-window #btn-Save').click();
  await app.sleep(8);

  // 5. The Marg Online Designer opens (ribbon Home, Report, Layout, View; Bands) for the new report
  let fr = await id.designer(page);
  await expect(fr.getByText('Marg Books Online Designer')).toBeVisible();
  for (const tab of ['home', 'report', 'layout', 'view', 'bands']) await expect(fr.locator(`a.d-tab[data-tab="${tab}"]`)).toBeVisible();
  expect(await page.locator('#rep').getAttribute('src'), 'the designer is opened for the new report').toContain(id.DESIGN);

  // added (reviewer): variables - Data > Data Sources > <source> > drag the field into a band
  let dx = 250;
  for (const [src, field, band] of VARS) {
    await id.dragFieldIntoBand(app, fr, src, field, band, dx);
    dx += 180;
    expect(await id.designText(fr), `${src}.${field} is on the design`).toContain(`[${src}.${field}]`);
  }
  await app.screenshot('FE_ID_002_variables');

  // 6. Report > Save; close; Report Type = Sale Bill again; open the Report list
  await id.saveDesign(app);
  await app.goto('/dashboard');
  await id.openManageTemplate(app);
  await id.chooseSaleBill(app);
  expect(await id.reportNames(page), 'QA_ID_Sale_01 is listed under Sale Bill').toContain(id.DESIGN);
  fr = await id.openDesign(app, id.DESIGN);
  const text = await id.designText(fr);
  for (const [src, field] of VARS) expect(text, `saved design keeps ${src}.${field}`).toContain(`[${src}.${field}]`);
  await app.screenshot('FE_ID_002');
});
