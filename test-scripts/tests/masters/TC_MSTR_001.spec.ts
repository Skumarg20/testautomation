// TC_MSTR_001: Open Master > Inventory Master > Item   (P2; scenario IM-01)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Tracker: SharePoint MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team', row 550 (Priyanka Dixit): remark
//   "Working fine".
// Rewritten 16-Dec-2026 over the old AI script (never run); its selectors (header cells, Griddeletetbtn) are kept.
// Test data: none (read only). Company: QA GST Billing General (the sheet: "any QA trade company works").
// Data notes: Master > Inventory Master > Item is opened with its key Alt+I, as every item spec that passed live does.
// Column names (code): ItemMasterComponent.columnDefs (itemmaster.component.ts:589-675) heads the product-name column
//   (field 'Product') with multiTranslation("itemCreate.Description") = "Description"; Packing (getPackingColName),
//   Company, Stock, Unit, Sale Rate, Action follow. The sheet's "Product" column (written from the field name, never
//   checked live) is that column: the spec asserts its real heading "Description" on col-id Product, plus the other five.
// Live 30-Dec-2026 (baseline run, anuj): heads were Description, Packing, Stock, Unit, Sale Rate, Action, Company (the
//   draft asserted the heading "Product" and failed there).
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; fixed 30-Dec-2026 by tracker agent F1 (STATUS_F1.md has the live result).
// Live status 30-Dec-2026: PASS - runs/F1_4/ajay/TC_MSTR_001-1 (17:45, QA GST Billing General, login ajay) (artifacts/tracker_2026-12-30).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as f1 from '../../lib/trackerF1Steps';

const m8 = f1.m8;

test('Open Master > Inventory Master > Item → Alt+I → grid loads → window "Item List", "Create" (F2) button, Search box, columns Description (Product) / Packing / Company / Stock / Unit / Sale Rate → every row has Edit/F3 and Delete → Tax Info panel (HSN/SAC, IGST %, CGST %, SGST %) for the selected row → no error toast',
  { tag: ['@TC_MSTR_001', '@p2', '@masters', '@item-master'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_001', createsData: false });
  let read: () => Promise<string> = async () => '';

  await test.step('1. Log in and open the QA company from the company list', async () => {
    await app.useCompany(os.COMPANY);
    await os.home(app);
  });

  await test.step('2-3. From the top menu open Master > Inventory Master > Item; wait for the grid to load', async () => {
    read = f1.toasts(app);
    await app.press('Alt+i', { note: 'Master > Inventory Master > Item (Alt+I)' });
    await app.waitText('Item List');
    await app.assertVisible('xpath=(//div[@role="row"][@row-index]//div[@col-id="Product"])[1]', { note: 'the grid has rows' });
    await app.sleep(2);
  });

  await test.step('4. Look at the window title, the toolbar buttons and the grid columns', async () => {
    // A window titled "Item List" opens
    await app.assertText('Item List');
    // A "Create" button (F2) is shown
    await app.assertVisible('xpath=//button[contains(normalize-space(.),"Create")]', { note: 'Create button' });
    // columns Product (heading "Description"), Packing, Company, Stock, Unit and Sale Rate, with a "Search" box above
    await app.assertVisible(m8.SEARCH, { note: 'Search box' });
    if (!app.failed) {
      const heads = await app.page.evaluate(() => [...document.querySelectorAll('.ag-header-cell[col-id]')]
        .map((h) => ({ id: h.getAttribute('col-id') || '', text: ((h as HTMLElement).innerText || '').trim() })));
      await app.note(`Grid heads: ${heads.map((h) => `${h.id}=${h.text}`).join(', ')}`);
      expect(heads.map((h) => h.text), 'grid columns').toEqual(expect.arrayContaining(['Description', 'Packing', 'Company', 'Stock', 'Unit', 'Sale Rate']));
      expect(heads.find((h) => h.id === 'Product')?.text, 'the product-name column (col-id Product) is headed "Description"').toBe('Description');
      // each row has "Edit/F3" and "Delete" buttons (live 30-Dec-2026, run F1_3: the grid pads the list with empty filler
      // rows below the items; those have no Product text and no buttons, so only rows with a product are counted)
      const rows = await app.page.evaluate(() => {
        const idx = [...new Set([...document.querySelectorAll('[role=row][row-index] [col-id="Product"]')]
          .filter((c) => ((c as HTMLElement).innerText || '').trim() !== '')
          .map((c) => c.closest('[role=row]')!.getAttribute('row-index')))];
        return idx.map((i) => ({
          i,
          edit: !!document.querySelector(`[role=row][row-index="${i}"] button[id^="Grideditbtn"]`),
          del: !!document.querySelector(`[role=row][row-index="${i}"] button[id^="Griddeletetbtn"]`),
        }));
      });
      expect(rows.length, 'rows shown').toBeGreaterThan(0);
      expect(rows.filter((r) => !r.edit || !r.del), 'rows without an Edit/F3 or a Delete button').toEqual([]);
    }
    // a Tax Info panel (HSN/SAC, IGST %, CGST %, SGST %) shows for the selected row
    await app.click('xpath=(//div[@role="row"][@row-index="0"]//div[@col-id="Product"])[1]', { note: 'Select the first row' });
    await app.sleep(1.5);
    for (const t of ['Tax Info', 'HSN/SAC', 'IGST %', 'CGST %', 'SGST %']) await app.assertText(t);
    // No error toast appears
    const said = await read();
    await app.note(`Toasts since the Item List was opened: ${said || '(none)'}`);
    if (!app.failed) expect(said, 'toasts since the Item List was opened').not.toMatch(/error|fail|wrong|exception|invalid/i);
    await app.screenshot('TC_MSTR_001');
  });

  await os.home(app);
});
