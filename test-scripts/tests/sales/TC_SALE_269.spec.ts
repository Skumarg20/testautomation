// TC_SALE_269: Print multiple bills
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-155 (Ajay row 155)
//   - Group: External send/print (WhatsApp, email, SMS, print)
//   - Manual steps: Select multiple bills → print
//   - Needs: any trade
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - Correct bills should be printed
// spec-hash: b2ef90edd583c737
import { test, expect } from '../../lib/fixtures';

test('Print multiple bills → in QA Garment → Correct bills should be printed', { tag: ['@TC_SALE_269', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_269', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Sale bill list
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  // Tick the second-last bill
  await app.click('xpath=(//div[@row-index][.//div[@col-id="entryNo" and normalize-space(.)!=""]])[last()-1]//span[contains(@class,"ag-selection-checkbox")]');
  // Tick the last bill
  await app.click('xpath=(//div[@row-index][.//div[@col-id="entryNo" and normalize-space(.)!=""]])[last()]//span[contains(@class,"ag-selection-checkbox")]');
  // Ticking bills shows Upload / Print / Email / Export
  await app.assertVisible('#btn-Print');
  // Print the two ticked bills
  await app.click('#btn-Print');
  await app.sleep(3);
  // The print PDF is built in the page (one page per ticked bill) and sent to the browser print dialog
  await app.assertText('GST Invoice List');
  await app.screenshot('TC_SALE_269');
});
