// TC_CMAS_057: Cost Centre Management = No: Payment voucher opens no allocation window
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: trade:all, settings, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Cost Centre Management = No
//   - Manual steps: Accounting > Payment voucher -> Dr line on an expense ledger -> amount -> Enter
//   - KB: CostCenter_Functional_Specification_DRAFT.md#5 (CC-AC-002)
// Expected:
//   - No cost centre allocation window opens
// Destructive: yes
// spec-hash: 1349d41a10ca8b83
import { test, expect } from '../../lib/fixtures';

test('Cost Centre Management = No: Payment voucher opens no allocation window → in QA Billing General → set Cost Centre Management = No → pick QA_Exp_Rent → No cost centre allocation window opens', { tag: ['@TC_CMAS_057', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_057', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Cost Centre Management = No'] });
  // Precondition: Cost Centre Management = No
  await app.ensureSetting('Cost Centre Management = No', { optionalEnv: true });
  await app.setSetting('Cost Centre Management = No');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Payment single entry
  await app.press('Control+F2');
  await app.waitText('Payment Voucher');
  await app.sleep(4);
  // Payment Mode Cash
  await app.press('Enter');
  await app.sleep(1.5);
  // Open the ledger list
  await app.press('Space', { target: '#txt-ledgerLinkID-0', note: 'Open the ledger list' });
  await app.waitText('Ledger Master');
  await app.sleep(1);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Exp_Rent', { insideModal: true });
  await app.sleep(2.5);
  // Pick QA_Exp_Rent
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Exp_Rent"]', { insideModal: true, note: 'Pick QA_Exp_Rent' });
  await app.press('Enter');
  await app.sleep(3);
  await app.press('Control+A', { target: '#txt-drAmount-0' });
  await app.press('5', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  await app.press('0', { target: '#txt-drAmount-0' });
  await app.sleep(0.3);
  // Amount 500
  await app.press('Enter', { target: '#txt-drAmount-0' });
  await app.sleep(2);
  // No cost centre allocation window
  await app.assertNoText('Cost Centre');
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Allocation")]');
  await app.screenshot('TC_CMAS_057');
  await app.press('Escape');
  await app.sleep(1.5);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
