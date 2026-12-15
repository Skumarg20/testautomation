// TC_CHEM_065: Ask patient start and save = Start: patient window opens before item entry
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, patient, settings, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Sale Bill > Ask patient start and save ? (CR 2371, key Askpatientstartandsave) = Start (crawl value is Save)
//   - Manual steps: Sale > Bill -> Create -> Cash
//   - KB: 02-frontend-architecture.md 2.6 (4154 / 2371 / 4590 / 4028 form validators :1604-1607); ContRoomSettingSaleBill form field Askpatientstartandsave
// Expected:
//   - Patient / doctor entry is asked at the start of the bill, before the item grid
// Destructive: yes
// spec-hash: 6e0a85ed8355c2e0
import { test, expect } from '../../lib/fixtures';

test('Ask patient start and save = Start: patient window opens before item entry → in QA Chemist → Patient / doctor entry is asked at the start of the bill, before the…', { tag: ['@TC_CHEM_065', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_065', createsData: false });
  await app.useCompany('QA Chemist', { preconds: ['key Askpatientstartandsave) = Start'] });
  // Precondition: key Askpatientstartandsave) = Start
  await app.ensureSetting('key Askpatientstartandsave) = Start', { optionalEnv: true });
  // Runner restores after the run
  await app.setSetting('Ask patient start and save ? = Start');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.openScreen('sale_bill');
  await app.click('xpath=//input[contains(@class,"mydate")]');
  // Date; Cash party
  await app.press('Enter');
  await app.sleep(2);
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  // Enter after the cash party
  await app.press('Enter');
  await app.sleep(2);
  // Patient entry asked before the grid
  await app.assertVisible('ngb-modal-window:has-text("PATIENT LIST"), [formcontrolname="PatientName"]:focus, [formcontrolname*="obile"]:focus');
  // Grid not reached yet
  await app.assertNotVisible('#txt-tmp_barcode-0:focus');
  await app.screenshot('TC_CHEM_065');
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
