// TC_SALE_357: Bill created in another company never appears here
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:garment, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/sales-invoice.md SI-27 (skip with reason)
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - A sale bill saved in another company (QA Pharma Distribution, party QA_Party_MH) does not appear in this company's sale bill list: searching its party here gives Not Found, while this company's own bills are listed and searchable.
// spec-hash: 2813d7c1c776effd
import { test, expect } from '../../lib/fixtures';

test('Bill created in another company never appears here → in QA Garment → pick QA_Party_MH → pick QA_Party_Debtor → A sale bill saved in another company (QA Pharma Distribution, party Q…', { tag: ['@TC_SALE_357', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_357', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  // Sale bill list (GST Invoice List)
  await app.press('Alt+m');
  await app.waitText('GST Invoice List');
  await app.sleep(3);
  // Period drop-down
  await app.clickText('Today');
  await app.sleep(1);
  // This Month (bills of 18-11-2026 here and in the other QA companies)
  await app.clickText('This Month');
  await app.sleep(4);
  // This company's own bills are listed (QA_Party_Debtor)
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"QA_Party_Debtor")]');
  // Party used only in QA Pharma Distribution (bills saved there on 18-11-2026, e.g. TC_SALE_273/288)
  await app.fill('placeholder=Search here..', 'QA_Party_MH');
  await app.sleep(3);
  // No bill of the other company appears here
  await app.assertNotVisible('xpath=//div[@role="row"][contains(.,"QA_Party_MH")]');
  // The search says: QA_Party_MH Not Found!
  await app.waitText('QA_Party_MH Not Found!');
  await app.screenshot('TC_SALE_357');
  // Control: the same search finds this company's bills
  await app.fill('placeholder=Search here..', 'QA_Party_Debtor');
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"QA_Party_Debtor")]');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
});
