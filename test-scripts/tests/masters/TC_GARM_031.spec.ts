// TC_GARM_031: Generate Barcode on Create Item follows Barcode Numbering Style (Automatic / Manual)
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:garment, masters, barcode, settings, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Barcode Numbering Style = Automatic, then Manual (backup/restore)
//   - Manual steps: Item (+) -> look at Generate Barcode dropdown
//   - KB: onedrive Generate_Barcode_v1.0.docx#1.2/#1.4 (Generate Barcode Automatic/Manual follow CR Barcode Numbering Style; disabled when Barcode Required = Master wise)
// Expected:
//   - The dropdown default matches the Control Room style; with Barcode Required = Master wise the Generate Barcode field is disabled
// Destructive: yes
// spec-hash: 065a9746d87ebfda
import { test, expect } from '../../lib/fixtures';

// 16-Dec-2026 sheet-step conversion: NOT converted (it changes Barcode Management settings (one-way) - needs a QA company made for it). This old AI script (never run) is kept but
// switched off so it can never run by mistake; see artifacts/convert/REPORT.md.
test.fixme(true, 'it changes Barcode Management settings (one-way) - needs a QA company made for it');

test('Generate Barcode Follows Barcode Numbering Style → QA Garment → Style Automatic → Create Item Shows Automatic → Style Manual → Shows Manual → Barcode Required Master Wise → Field Disabled', { tag: ['@TC_GARM_031', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_031', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Barcode Numbering Style = Automatic'] });
  // Precondition: Barcode Numbering Style = Automatic
  await app.ensureSetting('Barcode Numbering Style = Automatic', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.setSetting('Barcode Required = Parameter wise');
  await app.assertSetting('Barcode Required = Parameter wise');
  await app.setSetting('Barcode Numbering Style = Automatic');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  await app.assertText('Generate Barcode');
  await app.readValue('xpath=//*[normalize-space(text())="Generate Barcode"]/ancestor::*[.//select][1]//select', 'gb1');
  // Generate Barcode = Automatic
  await app.assertSame('{ctx.gb1}', 'Automatic');
  await app.screenshot('TC_GARM_031_auto');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.setSetting('Barcode Numbering Style = Manual');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  await app.readValue('xpath=//*[normalize-space(text())="Generate Barcode"]/ancestor::*[.//select][1]//select', 'gb2');
  // Generate Barcode = Manual
  await app.assertSame('{ctx.gb2}', 'Manual');
  await app.screenshot('TC_GARM_031_manual');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.setSetting('Barcode Required = Master wise');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Master wise: Generate Barcode disabled
  await app.assertDisabled('xpath=//*[normalize-space(text())="Generate Barcode"]/ancestor::*[.//select][1]//select');
  await app.screenshot('TC_GARM_031_master');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  await app.openScreen('dashboard');
  await app.cleanup(async () => {
    await app.sleep(3);
    await app.setSetting('Barcode Numbering Style = Automatic');
    await app.setSetting('Barcode Required = Parameter wise');
  });
});
