// FE_ID_004: Party State field in a design prints the party's state (regression MBC-15832)
// Source: Downloads/invoice_design_2_reviewed.xlsx - reviewer's Correct Steps used (PartyData > 'State', not Party_statecode; ReportTitle1)
// Module: utilities (Invoice Designer)   Priority: p2   Type: Regression
// Preconditions: design QA_ID_Sale_01; Manage Invoice Layout > Sale > Bill = Invoice Designer / QA_ID_Sale_01 (replaces
//   'Invoice Format = Invoice Design'; put back after); ledger QA_Party_State with state Rajasthan (created when missing)
// Test data: sale bill of QA_Party_State
// Expected: the party's state prints on the bill
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';

const PARTY = 'QA_Party_State';
const STATE = 'Rajasthan';

test('Party State in a design prints → Invoice Design → Sale Bill → QA_ID_Sale_01 → Data Sources > PartyData > drag State into ReportTitle1 → Report > Save → print sale bill of QA_Party_State with QA_ID_Sale_01 → Preview shows Rajasthan',
  { tag: ['@FE_ID_004', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_004', createsData: true });
  await id.enterCompany(app);
  try {
    // 1. Invoice Design; Sale Bill; QA_ID_Sale_01
    await id.openManageTemplate(app);
    await id.chooseSaleBill(app);
    await id.ensureDesign(app, id.DESIGN);          // precondition
    const fr = await id.openDesign(app, id.DESIGN);

    // 2. PartyData > drag 'State' (not Party_statecode) into ReportTitle1; Report > Save
    if (!(await id.designText(fr)).includes('[PartyData.State]')) await id.dragFieldIntoBand(app, fr, 'PartyData', 'State', 'ReportTitle1', 900);
    expect(await id.designText(fr), 'State is on the design').toContain('[PartyData.State]');
    expect(await id.designText(fr), 'Party_statecode was not used').not.toContain('[PartyData.Party_statecode]');
    await id.saveDesign(app);
    await app.screenshot('FE_ID_004_design');

    await id.useBillLayout(app, 'designer', id.DESIGN);

    // 3. Print a sale bill of QA_Party_State with QA_ID_Sale_01 > Preview
    await id.saveSaleBill(app, PARTY, { state: STATE });
    await app.waitText('Select Format');
    const text = await id.previewWith(app, id.DESIGN);
    await app.screenshot('FE_ID_004_preview');
    expect(text, "the preview prints the party's state").toContain(STATE);
    await id.closePrint(app);
    await id.leaveSaleBill(app);
  } finally {
    await id.putBackBillLayout(app);
  }
});
