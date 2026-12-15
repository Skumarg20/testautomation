// TC_CHEM_049: BRK/EXP Receive menu appears only when Control Room BRK/EXP Receive = Yes (Chemist default No)
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:chemist, trade:pharma, settings, breakage-expiry, menu, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > BRK/EXP Receive (CR 4055) = No, then Yes (backup -> change -> restore)
//   - KB: registry:setting:4055 (base T, business type 5 = F); crawl: CHEMIST AUTOMATION has 'BRK/EXP Receive = Yes'
// Expected:
//   - No: Sale menu has no Brk/Exp Receive. Yes: Sale > Brk/Exp Receive is listed and opens
//   - A freshly created Chemist company starts with BRK/EXP Receive = No; a Pharma company with Yes
// Destructive: yes
// spec-hash: ac719fd5f3b5c8da
import { test, expect } from '../../lib/fixtures';

test('BRK/EXP Receive menu appears only when Control Room BRK/EXP Receive = Yes (Chem… → in QA Chemist → set BRK/EXP Receive = No → No: Sale menu has no Brk/Exp Receive. Yes: Sale > Brk/Exp Receive is…', { tag: ['@TC_CHEM_049', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_049', createsData: false });
  await app.useCompany('QA Chemist', { preconds: ['BRK/EXP Receive = No'] });
  // Precondition: BRK/EXP Receive = No
  await app.ensureSetting('BRK/EXP Receive = No', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.setSetting('BRK/EXP Receive = No');
  await app.openScreen('dashboard');
  await app.waitText('Net Sale');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Side menu: fold the other group
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // No: Sale menu has no Brk/Exp Receive
  await app.assertNotVisible('xpath=//a[starts-with(@id,"menu-2-") and @title="Brk/Exp Receive"]');
  await app.screenshot('TC_CHEM_049_no');
  await app.setSetting('BRK/EXP Receive = Yes');
  await app.openScreen('dashboard');
  await app.waitText('Net Sale');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Side menu: fold the other group
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Yes: Brk/Exp Receive listed
  await app.assertVisible('xpath=//a[starts-with(@id,"menu-2-") and @title="Brk/Exp Receive"]');
  // Open it
  await app.click('xpath=//a[starts-with(@id,"menu-2-") and @title="Brk/Exp Receive"]');
  await app.sleep(4);
  // Brk/Exp Receive screen opens
  await app.assertText('Brk');
  await app.screenshot('TC_CHEM_049_yes');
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
