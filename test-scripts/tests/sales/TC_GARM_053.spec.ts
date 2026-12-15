// TC_GARM_053: Garment sale bill puts the cursor in the Barcode cell after the party
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:garment, sales, keyboard, ui, passed
// Preconditions:
//   - Manual steps: Sale > Bill > Create/F2 -> select party -> Enter
//   - KB: scenarios/sales-invoice.md (LIVE 2026-10-05: after party Enter the cursor is in the barcode cell); spec barcode-generation-scanning.md (focus sometimes stops on Store; Enter there opens the first Barcode cell)
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
// Expected:
//   - Focus is in the Barcode column of row 1 (or on Store, and one more Enter reaches the Barcode cell)
// spec-hash: cda229aa1c54a4b4
import { test, expect } from '../../lib/fixtures';

test('Garment sale bill puts the cursor in the Barcode cell after the party → in QA Garment → open Sale Bill → pick QA_Party_Debtor → Focus is in the Barcode column of row 1 (or on Store, and one more En…', { tag: ['@TC_GARM_053', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_053', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  await app.sleep(3);
  // Party Name
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Control+a');
  await app.fill('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Enter on QA_Party_Debtor
  await app.press('Enter');
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Cursor is in the Barcode cell of row 1
  await app.assertVisible('#txt-tmp_barcode-0:focus');
  await app.screenshot('TC_GARM_053');
  // Esc Close the bill (nothing entered)
  await app.clickText('Close');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
});
