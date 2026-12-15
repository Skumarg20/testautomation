// TC_CHEM_161: Brk/Exp Receive Challan and Brk/Exp Issue Challan menus follow their Control Room switches
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:chemist, trade:pharma, breakage-expiry, challan, settings, menu, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: BRK/EXP Receive Challan (CR 4016), BRK/EXP Issue Challan (CR 4017): Chemist crawl Yes, Pharma crawl No
//   - KB: control-room-registry.md rows 4016/4017; menu-master appendix (extra1 17 'Brk/Exp <Challan>' Sale, extra1 'Brk/Exp Issue <Challan>' Purchase)
// Expected:
//   - Chemist company: Sale > Brk/Exp <Challan> and Purchase > Brk/Exp Issue <Challan> are listed. Pharma company: not listed
// Destructive: yes
// spec-hash: abdb42c074a51105
import { test, expect } from '../../lib/fixtures';

test('Brk/Exp Receive Challan and Brk/Exp Issue Challan menus follow their Control Ro… → in QA Chemist → in QA Pharma Distribution → Chemist company: Sale > Brk/Exp <Challan> and Purchase > Brk/Exp Issu…', { tag: ['@TC_CHEM_161', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_161', createsData: false });
  await app.useCompany('QA Chemist');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.assertSetting('BRK/EXP Receive Challan = Yes');
  await app.assertSetting('BRK/EXP Issue Challan = Yes');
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
  // QA Chemist: Sale > Brk/Exp Receive Challan listed
  await app.assertVisible('xpath=//a[starts-with(@id,"menu-2-") and contains(@title,"Brk") and contains(@title,"Challan")]');
  // Side menu: fold the other group
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // QA Chemist: Purchase > Brk/Exp Issue Challan listed
  await app.assertVisible('xpath=//a[starts-with(@id,"menu-3-") and contains(@title,"Brk") and contains(@title,"Challan")]');
  await app.screenshot('TC_CHEM_161_chemist');
  await app.useCompany('QA Pharma Distribution');
  await app.assertSetting('BRK/EXP Receive Challan = No');
  await app.assertSetting('BRK/EXP Issue Challan = No');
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
  // Pharma: no Brk/Exp Receive Challan
  await app.assertNotVisible('xpath=//a[starts-with(@id,"menu-2-") and contains(@title,"Brk") and contains(@title,"Challan")]');
  // Side menu: fold the other group
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Pharma: no Brk/Exp Issue Challan
  await app.assertNotVisible('xpath=//a[starts-with(@id,"menu-3-") and contains(@title,"Brk") and contains(@title,"Challan")]');
  await app.screenshot('TC_CHEM_161_pharma');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
});
