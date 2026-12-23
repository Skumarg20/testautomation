// FE_ID_003: Party Address_1 dragged into the ReportTitle1 band of a design prints on the sale bill
// Source: Downloads/invoice_design_2_reviewed.xlsx - reviewer's Correct Steps used ('Header part' is not a band: ReportTitle1; PartyData)
// Module: utilities (Invoice Designer)   Priority: p1   Type: Functional
// Preconditions: design QA_ID_Sale_01 exists (FE_ID_002; made by the set-up when missing); the bill prints with the design:
//   old 'Control Room > Invoice Format = Invoice Design' is now Control Room > Manage Invoice Layout > Sale > Bill =
//   Invoice Designer / QA_ID_Sale_01 (reviewer: 'we have now invoice layout option'; put back after the test);
//   ledger QA_Party_Addr with Address 'QA Lane 1' (created when missing)
// Test data: sale bill to QA_Party_Addr, 1 x QA_Item_GST12
// Expected: the preview prints the party address 'QA Lane 1'
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';

const PARTY = 'QA_Party_Addr';
const ADDRESS = 'QA Lane 1';

test('Party Address_1 in a design prints → Invoice Design → Sale Bill → QA_ID_Sale_01 → Data Sources > PartyData > drag Address_1 into ReportTitle1 → Report > Save → save sale bill to QA_Party_Addr → Select Format QA_ID_Sale_01 → Preview shows QA Lane 1',
  { tag: ['@FE_ID_003', '@p1', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_003', createsData: true });
  const page = app.page;
  await id.enterCompany(app);
  try {
    // 1. Invoice Design (password only on the first open of the session); Sale Bill; QA_ID_Sale_01
    await id.openManageTemplate(app);
    await id.chooseSaleBill(app);
    await id.ensureDesign(app, id.DESIGN);          // precondition
    let fr = await id.openDesign(app, id.DESIGN);

    // 2. Data panel > Data Sources > PartyData > drag 'Address_1' into the ReportTitle1 band
    if (!(await id.designText(fr)).includes('[PartyData.Address_1]')) await id.dragFieldIntoBand(app, fr, 'PartyData', 'Address_1', 'ReportTitle1', 700);
    expect(await id.designText(fr), 'Address_1 is on the design').toContain('[PartyData.Address_1]');

    // 3. Report > Save (reopened: still there)
    await id.saveDesign(app);
    await app.goto('/dashboard');
    await id.openManageTemplate(app);
    await id.chooseSaleBill(app);
    fr = await id.openDesign(app, id.DESIGN);
    expect(await id.designText(fr), 'the saved design keeps Address_1').toContain('[PartyData.Address_1]');
    await app.screenshot('FE_ID_003_design');

    // precondition: bills print with the design (Manage Invoice Layout)
    await id.useBillLayout(app, 'designer', id.DESIGN);

    // 4. Save a sale bill to QA_Party_Addr; Select Format = QA_ID_Sale_01 > Preview
    await id.saveSaleBill(app, PARTY, { address1: ADDRESS });
    await app.waitText('Select Format');
    const text = await id.previewWith(app, id.DESIGN);
    await app.screenshot('FE_ID_003_preview');
    expect(text, 'the preview prints the party address').toContain(ADDRESS);
    await id.closePrint(app);
    await id.leaveSaleBill(app);
  } finally {
    await id.putBackBillLayout(app);
  }
});
