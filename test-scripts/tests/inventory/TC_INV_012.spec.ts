// TC_INV_012: Print with no item chosen   (P2)
// Source: test-cases/library/inventory.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Garment (sheet). No data needed; nothing is printed.
// Screens: lib/barcodeSteps (Print Barcode, select#Type, picker Ok, 'P Print', format window check); toasts read with
// lib/outstandingSteps.watchToasts. Messages: e2e_specs/barcode-generation-scanning.md probes 11-13 (seen live 2026-10-09).
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as bs from '../../lib/barcodeSteps';
import * as os from '../../lib/outstandingSteps';

const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Print with no item chosen → QA Garment → Print Barcode: P Print on an empty grid → "Please Select Item First", no format window → Item Wise, Ok with nothing ticked → "You Have To Select Atleast One Item."',
  { tag: ['@TC_INV_012', '@p2', '@inventory', '@barcode'] }, async ({ app }) => {
  app.meta({ id: 'TC_INV_012', createsData: false });
  let toasts = async () => '';

  try {
    await app.useCompany(bs.GARMENT);

    await test.step('1. Click the top search box ("Type to search"), type print barcode and choose "Print Barcode" (menu: Report > Accounts Report > Misc. Report > Print Barcode)', async () => {
      await bs.openPrintBarcode(app);
    });

    await test.step('2. The "Barcode Printing" screen opens (store Main Store; buttons P Print, F9 Clear, Clear Qty)', async () => {
      await app.assertText('Barcode Printing');
      await app.assertText('Main Store');
      await app.assertVisible('xpath=//button[normalize-space()="P Print"]');
      await app.assertVisible('xpath=//button[normalize-space()="F9 Clear"]');
      await app.assertVisible('xpath=//button[normalize-space()="Clear Qty"]');
      halt(app);
      expect((await bs.gridRows(app)).length, 'the grid is empty (no item chosen)').toBe(0);
    });

    await test.step('3. Without choosing any item, click "P Print"', async () => {
      toasts = os.watchToasts(app);
      await bs.pressPrint(app);
    });

    await test.step('4. Read the toast', async () => {
      halt(app);
      const said = await toasts();
      await app.note(`Toast after P Print: ${said || '(none)'}`);
      expect(said, 'toast "Please Select Item First"').toMatch(/Please Select Item First/i);
      expect(await bs.formatOpen(app), 'no format window opens').toBe(false);
    });

    await test.step('5. In Print Criteria select "Item Wise"; in "Select Item" tick nothing and click Ok', async () => {
      await bs.criteria(app, 'Item Wise');
      await app.waitText('Select Item');
      await app.sleep(2);
      toasts = os.watchToasts(app);
      await bs.pickerOk(app);
    });

    await test.step('6. Read the toast', async () => {
      halt(app);
      const said = await toasts();
      await app.note(`Toast after Ok: ${said || '(none)'}`);
      expect(said, 'toast "You Have To Select Atleast One Item."').toMatch(/You Have To Select Atleast One Item\./i);
    });
  } finally {
    await app.cleanup(async () => {
      await bs.closeWindows(app);
      await bs.home(app);
    });
  }
});
