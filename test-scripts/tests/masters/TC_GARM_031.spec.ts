// TC_GARM_031: Barcode on Create Item follows Barcode Numbering Style (Automatic / Manual)   (P2)
// Source: reviewer sheet D:\Merged_Test_Cases.xlsx (S.No 36, Priyanka). Reviewer remarks (the truth): "1- After search
// 'Barcode Management' select 'Yes' from dropdown then configure button will visible. 2- After configure need to set Barcode
// Required as 'Master Wise' to check barcode field in Item Master. 3- When set Barcode required as 'Manual' then barcode
// field will visible but value need to add manually."
// KB: onedrive Barcode v1.0.1.docx#1.5 (Master wise: Barcode field on the item; Automatic = number from the configuration,
// incremented item wise; Manual = the user types it), Generate_Barcode_v1.0.docx#1.2.
// Rewritten 25-Dec-2026 for app 4.3.617.b: Create Item has no 'Generate Barcode' dropdown any more. Seen live (probe,
// QA Garment): Barcode Required = Parameter wise (the QA baseline) -> no Barcode box; Master wise + Automatic -> 'Barcode'
// box #txtBarcode at the top of Basic Info, pre-filled with a number (11110001); Master wise + Manual -> the same box,
// empty, typing is kept. (The box was NOT disabled with Automatic, so that is not asserted: the reviewer does not ask it.)
// Settings: Barcode Management = Yes is only read (QA baseline). Barcode Required and Barcode Numbering Style are changed with
// app.ensureSetting (the sheet's Control Room backup/restore): the fixture puts them back to the QA baseline (Parameter wise /
// Automatic) after the test. No item is saved (every Create Item window is closed unsaved).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const COMPANY = 'QA Garment';
const BOX = '#txtBarcode';

/** Master > Inventory Master > Item (Alt+I) > F2: the 'Create Item' window. */
async function createItem(app: App): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Alt+I)' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create/F2' });
  await app.waitText('Create Item');
  await app.sleep(3);
}

/** Close the open Create Item without saving (Esc, Yes). */
async function closeUnsaved(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc: close unsaved' });
  await app.sleep(1);
  await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, optional: true, note: 'Yes, close' });
  await app.sleep(2);
}

/** 'Barcode required?' as the item form shows it (it follows the Control Room). */
async function itemBarcodeRequired(app: App): Promise<string> {
  if (app.failed) return '';
  return ((await app.page.locator('select#barcode').first().evaluate((e) => (e as HTMLSelectElement).selectedOptions[0]?.text || '').catch(() => '')) || '').trim();
}

test('Barcode Field On Create Item Follows Barcode Numbering Style → QA Garment (Barcode Management Yes) → Barcode Required Master Wise, Style Automatic → Create Item Shows Barcode Pre-Filled → Style Manual → Barcode Field Shown Empty And Typed By Hand → Settings Put Back', { tag: ['@TC_GARM_031', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_031', createsData: false });
  let auto1 = '';

  await test.step('1. Log in and open the company QA Garment; Barcode Management = Yes (the Configure button is shown only then)', async () => {
    await app.useCompany(COMPANY);
    await app.assertSetting('Barcode Management = Yes');
  });

  await test.step('2-7. Control Room > Barcode Management > Configure: Barcode Required = Master wise, Barcode Numbering Style = Automatic; Save, Ok, the page reloads', async () => {
    await app.ensureSetting('Barcode Required = Master wise');
    await app.ensureSetting('Barcode Numbering Style = Automatic');
    await app.assertSetting('Barcode Required = Master wise');
    await app.assertSetting('Barcode Numbering Style = Automatic');
  });

  await test.step("8. Open Master > Inventory Master > Item, F2; read the Barcode field; close unsaved", async () => {
    await createItem(app);
    expect(await itemBarcodeRequired(app), "the item form's 'Barcode required?' is Master wise").toBe('Master wise');
    await app.assertVisible(BOX, { note: 'Master wise: the Barcode field is on Create Item' });
    if (!app.failed) auto1 = (await app.page.locator(BOX).first().inputValue()).trim();
    await app.note(`Barcode with Automatic: '${auto1}'`);
    await app.screenshot('TC_GARM_031_auto');
    // Automatic: the barcode comes by itself (a number from the barcode configuration)
    expect(auto1, 'Automatic: the Barcode field is pre-filled with a number').toMatch(/^\d+$/);
    await closeUnsaved(app);
  });

  await test.step('9. Set Barcode Numbering Style = Manual, save, and look at the Barcode field again (type one by hand)', async () => {
    await app.ensureSetting('Barcode Numbering Style = Manual');
    await app.assertSetting('Barcode Numbering Style = Manual');
    await createItem(app);
    await app.assertVisible(BOX, { note: 'Manual: the Barcode field is shown' });
    await app.assertValue(BOX, '', { note: 'Manual: the Barcode field is empty (no number given)' });
    const mine = `9${String(Date.now()).slice(-7)}`;
    await app.click(BOX, { note: 'Barcode field' });
    for (const ch of mine) await app.press(ch, { target: BOX, note: `Barcode ${mine} typed by hand` });
    await app.sleep(1);
    await app.assertValue(BOX, mine, { note: 'Manual: the typed barcode is kept' });
    await app.screenshot('TC_GARM_031_manual');
    await closeUnsaved(app);
  });

  await test.step('10-11. Restore the Control Room: Barcode Numbering Style = Automatic, Barcode Required = Parameter wise (QA baseline); then no Barcode field', async () => {
    await app.ensureSetting('Barcode Numbering Style = Automatic');
    await app.ensureSetting('Barcode Required = Parameter wise');
    await createItem(app);
    expect(await itemBarcodeRequired(app), "the item form's 'Barcode required?' is Parameter wise again").toBe('Parameter wise');
    await app.assertNotVisible(BOX, { note: 'Parameter wise: no Barcode field on Create Item' });
    await closeUnsaved(app);
    await os.home(app);
  });
});
