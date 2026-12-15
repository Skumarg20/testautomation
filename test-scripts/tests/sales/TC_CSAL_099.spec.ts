// TC_CSAL_099: Sale Quotation menu appears only when Control Room 'Sale Quotation' = Yes (default No)
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, quotation, passed
// Preconditions:
//   - Settings: Control Room > Sale Quotation = No, then Yes
//   - KB: registry setting 4173 (default ^^^^^^F all business types); menu 'Quotation /sale/salequotationbook'
//   - Settings: Control Room > Sale Quotation (No as found; the steps set Yes then put No back)
// Expected:
//   - No: Sale > Quotation hidden; Yes: shown
// Destructive: yes
// spec-hash: 834705509dd5895e
import { test, expect } from '../../lib/fixtures';

test('Sale Quotation menu appears only when Control Room \'Sale Quotation\' = Yes (defa… → in QA Computer Hardware → set Sale Quotation = No → No: Sale > Quotation hidden; Yes: shown', { tag: ['@TC_CSAL_099', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_099', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Computer Hardware', { preconds: ['Sale Quotation = No'] });
  // Precondition: Sale Quotation = No
  await app.ensureSetting('Sale Quotation = No', { optionalEnv: true });
  // Default No
  await app.setSetting('Sale Quotation = No');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(4);
  // Side menu: Purchase (folds Sale)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Sale menu is open
  await app.assertVisible('xpath=//a[starts-with(@id,"menu-2-") and @title="Bill"]');
  // No: Sale > Quotation is hidden
  await app.assertNotVisible('xpath=//a[starts-with(@id,"menu-2-") and @title="Quotation"]');
  await app.setSetting('Sale Quotation = Yes');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(4);
  // Side menu: Purchase (folds Sale)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Side menu: Sale
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Sale menu is open
  await app.assertVisible('xpath=//a[starts-with(@id,"menu-2-") and @title="Bill"]');
  // Yes: Sale > Quotation is shown
  await app.assertVisible('xpath=//a[starts-with(@id,"menu-2-") and @title="Quotation"]');
  await app.screenshot('TC_CSAL_099');
  await app.press('Alt+H');
  await app.sleep(3);
  // Put the setting back
  await app.setSetting('Sale Quotation = No');
});
