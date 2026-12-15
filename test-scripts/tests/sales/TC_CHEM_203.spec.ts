// TC_CHEM_203: ABHA button on the sale bill appears only for business type 5 with the ABHA Control Room value set
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, trade:pharma, abha, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: open Sale > Bill in the Chemist company and in the Pharma company
//   - KB: template-analysis-transaction.md 4.2 (ABHA button gated by SelectedCompany.bustype == 5 && getChemsitValueFromControlRoom() != '', processout.transaction.component.html:1211)
//   - Note: library abha.yaml covers the ABHA popup itself; this case only checks the gate
//   - Open question: library cases call the ABHA setting 'field 4426', but the KB registry names CR 4426 'IsMrWiseOutstanding'; confirm the id
// Expected:
//   - Chemist with the value set: ABHA button visible. Pharma (type 13): no ABHA button
// Destructive: yes
// spec-hash: a1d6359b1fe0a921
import { test, expect } from '../../lib/fixtures';

test('ABHA button on the sale bill appears only for business type 5 with the ABHA Con… → in QA Chemist → open Sale Bill → Chemist with the value set: ABHA button visible. Pharma (type 13): no…', { tag: ['@TC_CHEM_203', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_203', createsData: false });
  await app.useCompany('QA Chemist');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.openScreen('sale_bill');
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.press('Enter');
  await app.sleep(2);
  // Abha button on a Chemist bill (ABHA value set)
  await app.assertVisible('xpath=//*[starts-with(@id,"btnAbha")]');
  await app.screenshot('TC_CHEM_203_chemist');
  await app.closeForm();
  await app.useCompany('QA Pharma Distribution');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.openScreen('sale_bill');
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.press('Enter');
  await app.sleep(2);
  // No Abha button for business type 13
  await app.assertNotVisible('xpath=//*[starts-with(@id,"btnAbha")]');
  await app.screenshot('TC_CHEM_203_pharma');
  await app.closeForm();
});
