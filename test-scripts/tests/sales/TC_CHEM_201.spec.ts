// TC_CHEM_201: Chemist sale header hides Party No. / Invoice Date and shows Doctor mobile/name
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, trade:pharma, ui, doctor, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Manual steps: Sale > Bill -> Create in the Chemist company and in the Pharma company
//   - KB: template-analysis-transaction.md 4.2 (Party No / Invoice Date hidden for chemist and supermarket :183; patient mobile/name with centeralPatientList suggestion :234-248; doctor mobile/name chemist only)
// Expected:
//   - Chemist: no Party No. / Invoice Date; Patient and Doctor mobile/name present. Pharma: Party No. / Invoice Date shown; no Doctor fields
// Destructive: yes
// spec-hash: 3f21d3d2cdd3bf1f
import { test, expect } from '../../lib/fixtures';

test('Chemist sale header hides Party No. / Invoice Date and shows Doctor mobile/name → in QA Chemist → in QA Pharma Distribution → Chemist: no Party No. / Invoice Date; Patient and Doctor mobile/name…', { tag: ['@TC_CHEM_201', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_201', createsData: false });
  await app.useCompany('QA Chemist');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.waitText('Welcome To Marg Books');
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Bill No.');
  await app.sleep(3);
  // Bill Date
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.press('Enter');
  await app.sleep(4);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  await app.assertText('Patient Mob');
  await app.assertText('Patient Name');
  await app.assertText('Doctor Mob');
  await app.assertText('Doctor Name');
  await app.assertNoText('Party No.');
  await app.assertNoText('Invoice Date');
  await app.screenshot('TC_CHEM_201_chemist');
  await app.cleanup(async () => {
    // Leave the bill / popup
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Close button of the bill, if still open
    await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  await app.useCompany('QA Pharma Distribution');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.waitText('Welcome To Marg Books');
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Bill No.');
  await app.sleep(3);
  // Bill Date
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.press('Enter');
  await app.sleep(4);
  // Close the party list if it opened
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  await app.assertText('Party No.');
  await app.assertText('Invoice Date');
  await app.assertNoText('Doctor Mob');
  await app.assertNoText('Doctor Name');
  await app.screenshot('TC_CHEM_201_pharma');
  await app.cleanup(async () => {
    // Leave the bill / popup
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Close button of the bill, if still open
    await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
