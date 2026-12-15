// TC_CHEM_072: Centralized patient: a patient created in one company is available in another company
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:chemist, patient, settings, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Centerilized Patient (CR 4326) = Yes (default Yes; crawl: Chemist Yes)
//   - KB: registry:setting:4326 (^^^^^^T, read directly by the Control Room screen)
//   - Open question: scope of 'centralized' (all companies of the user? branches?) is not documented. Re-check 2026-11-17: only support:MB-29641 (request 'Centralized Patient-Wise Bill History at the time of Billing', related fix MBC-12684 Central Patient) - no description of which companies share patients
// Expected:
//   - Patient list of the second company shows the patient created in the first
// Destructive: yes
// spec-hash: a54a5fd8c88bdc3b
import { test, expect } from '../../lib/fixtures';

test('Centralized patient: a patient created in one company is available in another c… → in QA Chemist → save → in QA GST Chemist → Patient list of the second company shows the patient created in the f…', { tag: ['@TC_CHEM_072', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_072', createsData: false });
  await app.useCompany('QA Chemist', { preconds: ['Centerilized Patient = Yes'] });
  // Precondition: Centerilized Patient = Yes
  await app.ensureSetting('Centerilized Patient = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search
  await app.click('xpath=//div[contains(@class,"searchType")]/input');
  await app.waitText('Search All');
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Type to search"]', 'Patient', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//p[normalize-space()="Master / Other Master / Patient"]', { insideModal: true });
  await app.sleep(3);
  // Create patient
  await app.press('F2');
  await app.sleep(2);
  // Mobile
  await app.fill('xpath=//ngb-modal-window//input[contains(translate(@placeholder,"MOBILE","mobile"),"mobile") or contains(@formcontrolname,"obile")]', '{{mobile}}', { insideModal: true, saveAs: 'mob1' });
  // Name
  await app.fill('xpath=//ngb-modal-window//input[contains(translate(@placeholder,"NAME","name"),"name") or contains(@formcontrolname,"ame")][1]', 'QA_PAT_072', { insideModal: true });
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(.),"Save")]', { insideModal: true });
  await app.waitText('Saved Successfully');
  await app.sleep(2);
  // Second Chemist company of the same user
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search
  await app.click('xpath=//div[contains(@class,"searchType")]/input');
  await app.waitText('Search All');
  await app.fill('xpath=//ngb-modal-window//input[@placeholder="Type to search"]', 'Patient', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//p[normalize-space()="Master / Other Master / Patient"]', { insideModal: true });
  await app.sleep(3);
  // Centralized patient listed in the second company
  await app.waitText('QA_PAT_072');
  await app.screenshot('TC_CHEM_072');
  await app.cleanup(async () => {
    // Close any popup
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close an open bill
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.sleep(2);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1);
  });
});
