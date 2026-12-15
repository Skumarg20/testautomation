// TC_SALE_197: ask party in retail billing-don’t ask
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-198 (Ajay row 198)
//   - Group: Settings toggles
//   - Manual steps: enable setting to don’t ask->open bill
//   - Needs: changes tenant settings, xdist group
//   - Setting: Ask Party in Retail Billing #1 = Don't Ask (already so in this company; not changed)
// Expected:
//   - With Ask Party in Retail Billing = Don't Ask, a new sale bill opens with no Select Party window and Cash Account already selected as party
// spec-hash: 84fb0257010919a4
import { test, expect } from '../../lib/fixtures';

test('ask party in retail billing-don’t ask → in QA Billing General → set Ask Party in Retail Billing #1 = Don\'t Ask → With Ask Party in Retail Billing = Don\'t Ask, a new sale bill opens w…', { tag: ['@TC_SALE_197', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_197', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Don't Ask (already so in this company)
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // No party list opens
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Select Party")]');
  // Cash Account is selected by default
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  await app.screenshot('TC_SALE_197');
  // Leave the unsaved bill
  await app.press('Alt+h');
  // Transaction data will be loss? Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(2);
});
