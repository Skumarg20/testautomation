// TC_CPUR_096: Upload & Auto Read Invoice (PDF) maps the supplier bill for review before save   (P2)
// Source: backend/config/case_details.json = the reviewer's 'Validated Manual Test Steps' (Ashutosh Solanki sheet,
// tab 15-12-2026, verdict 'Review - usable', no gaps). Steps below word for word.
// Written 18-Dec-2026 from the live probes (P4-P6): after the party, 'How would you like to create your purchase bill?'
// offers 'Upload & Auto Read Invoice' -> 'Import your Purchase Bill' with the cards 'Excel/CSV File' and 'PDF File'
// (input#pdf-input, .pdf). The PDF is read by the external OCR service (PdfImportUrl, KB sales-purchase/12 I2/I6).
// Company: QA GST Billing General (os.COMPANY); supplier QA_Supplier (created when missing).
// Test data the script makes itself: a test supplier invoice PDF (no real supplier data) by lib/pdfFile.ts.
// Not saved: the bill is left (step 9 ends with the bill loaded in the purchase window).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';
import { writePdf } from '../../lib/pdfFile';

const SUPPLIER = 'QA_Supplier';
const ITEM = 'QA_Item_GST12';

test('Upload & Auto Read Invoice (PDF) maps the supplier bill for review before save',
  { tag: ['@TC_CPUR_096', '@p2', '@purchase', '@import', '@pdf'] }, async ({ app }) => {
  test.setTimeout(20 * 60_000);
  app.meta({ id: 'TC_CPUR_096', createsData: false });
  const billNo = os.freshName('QA096').replace('_', '-');
  const d = new Date();
  const today = `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
  const pdf = writePdf('QA_CPUR_096_invoice', [
    'TAX INVOICE',
    `Supplier: ${SUPPLIER}   GSTIN: 09AAACQ1234A1Z2   State: Uttar Pradesh`,
    `Invoice No: ${billNo}        Invoice Date: ${today}`,
    'Bill To: QA GST Billing General',
    '',
    'S.No  Description        HSN    Qty   Rate     Taxable   GST%   Amount',
    `1     ${ITEM}      8471   5     100.00   500.00    12     560.00`,
    '',
    'Taxable Value: 500.00   CGST 6%: 30.00   SGST 6%: 30.00',
    'Grand Total: 560.00',
  ]);

  try {
    await test.step('1. Open Purchase > Bill > Create', async () => {
      await app.useCompany(os.COMPANY);
      await pur.newPurchaseBill(app);
    });

    await test.step("2. Click 'Upload & Auto Read Invoice'", async () => {
      // live: the choice window comes after the party; the party of step 5 is picked here
      await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', SUPPLIER, { insideModal: true, note: `Search ${SUPPLIER}` });
      await app.sleep(2.5);
      if (!(await app.page.locator(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${SUPPLIER}"]`).count())) {
        await app.press('Escape');
        await td.pickOrCreateSupplier(app, SUPPLIER);
      } else {
        await app.click(`xpath=//ngb-modal-window//div[@col-id][normalize-space()="${SUPPLIER}"]`, { insideModal: true, note: `Pick ${SUPPLIER}` });
        await app.press('Enter');
      }
      await app.sleep(3);
      // live 18-Dec-2026: the button is inside the choice window 'How would you like to create your purchase bill?'
      // (buttons Upload & Auto Read Invoice / Start Manual Entry). r2 18-Dec: that window is NOT an ngb-modal-window, so the button is found anywhere; insideModal stays so the popup guard allows the click
      await app.waitText('How would you like to create your purchase bill?', { note: 'purchase bill choice window' });
      await app.click('xpath=(//button[normalize-space()="Upload & Auto Read Invoice"])[last()]', { insideModal: true, note: 'Upload & Auto Read Invoice' });
      await app.waitText('Import your Purchase Bill');
      await app.sleep(1.5);
    });

    await test.step('3-4. Choose PDF File, pick the file, Open; press Enter', async () => {
      const toasts = os.watchToasts(app);
      let picker = false;
      const h = async (fc: import('@playwright/test').FileChooser) => { picker = true; await fc.setFiles(pdf); };
      app.page.once('filechooser', h);
      // r3 18-Dec: the card sits inside the 'Import your Purchase Bill' popup, so the click is marked as a popup click
      // r4 18-Dec: an invisible input#pdf-input lies over the card and takes the click ("intercepts pointer events"), so the
      // user's click lands on that input - click it (opens the file picker); fallback below gives the file to it directly
      await app.click('#pdf-input', { insideModal: true, optional: true, note: 'PDF File (the file input over the card)' });
      await app.sleep(3);
      app.page.off('filechooser', h);
      if (!picker) {
        await app.note('No file picker from the PDF File card: the file is given to input#pdf-input');
        await app.page.locator('#pdf-input').setInputFiles(pdf);
      }
      await app.note(`PDF given: ${pdf.split(/[\\/]/).pop()} (picker: ${picker})`);
      // the external reader takes a while
      for (let i = 0; i < 18; i++) {
        await app.sleep(5);
        const t = (await app.page.locator('ngb-modal-window').allInnerTexts().catch(() => [] as string[])).join(' ');
        if (/Proceed|Party Bill|Bill No|Mapping|Next/i.test(t) || /error|fail|unable/i.test(await toasts())) break;
      }
      await app.note(`After upload: ${await toasts() || '(no message)'}; windows: ${(await app.page.locator('ngb-modal-window').allInnerTexts().catch(() => [] as string[])).join(' ').replace(/\s+/g, ' ').slice(0, 400)}`);
      await app.screenshot('TC_CPUR_096_uploaded');
      await app.press('Enter', { note: 'Enter' });
      await app.sleep(2);
    });

    await test.step('5-7. Select party; enter party bill number; click Proceed / F10', async () => {
      const partyInput = app.page.locator('xpath=(//ngb-modal-window)[last()]//input[contains(@id,"Party") or contains(@id,"party") or contains(@placeholder,"Party")]').first();
      // live 18-Dec-2026 (r5 screenshot TC_CPUR_096_uploaded): 'Select Party for Purchase Import' comes with the party
      // already set and its box disabled (#pdfPartyNameid = QA_Supplier); only 'Party Bill No.' is to be typed
      const partyLocked = (await partyInput.count()) ? !(await partyInput.isEditable().catch(() => false)) : false;
      if (partyLocked) {
        const v = await partyInput.inputValue().catch(() => '');
        await app.note(`Party already set by the app: '${v}'`);
        expect(v, 'the party of the bill is the supplier').toContain(SUPPLIER);
      } else if (await partyInput.count()) {
        await partyInput.fill(SUPPLIER);
        await app.sleep(2);
        await app.press('Enter', { note: `Party ${SUPPLIER}` });
      }
      // the 'Party Bill No.' box: by id/placeholder, else the first enabled text box of the window (r5: the party box is disabled)
      let billInput = app.page.locator('xpath=(//ngb-modal-window)[last()]//input[contains(@id,"Bill") or contains(@id,"bill") or contains(@placeholder,"Bill")]').first();
      if (!(await billInput.count())) billInput = app.page.locator('xpath=((//ngb-modal-window)[last()]//input[not(@disabled)][not(@type="hidden")][not(@type="file")])[1]');
      if (await billInput.count()) await billInput.fill(billNo);
      expect(await billInput.inputValue().catch(() => ''), 'Party Bill No. is filled').toBe(billNo);
      await app.note(`Party / bill no. fields: ${await partyInput.count()} / ${await billInput.count()}`);
      await app.click('xpath=(//ngb-modal-window)[last()]//button[contains(normalize-space(),"Proceed") or contains(normalize-space(),"F10")]', { insideModal: true, note: 'Proceed / F10' });
      await app.sleep(5);
    });

    await test.step('8. Check the mapped data', async () => {
      const t = (await app.page.locator('ngb-modal-window').allInnerTexts().catch(() => [] as string[])).join(' ');
      await app.note(`Mapped data: ${t.replace(/\s+/g, ' ').slice(0, 500)}`);
      await app.screenshot('TC_CPUR_096_mapped');
      // live 18-Dec-2026 (r6 screenshot TC_CPUR_096_mapped): 'Map Import Data' = a grid whose header row has one field select
      // per PDF column (Item Code, Item Name, Hsn Code, Item Packing, Item Batch, Exp Date, MRP rate, Item Qty, Item Free Qty ...)
      // above the PDF headers (Item Code, Product Name, HSN Code, ..., Quantity) and the item rows. The bill number is not in
      // this window (it was typed as Party Bill No. in step 6), so 'mapped header' = the column mapping of the header row.
      const picked = await app.page.locator('xpath=(//ngb-modal-window)[last()]//select').evaluateAll(
        (els) => els.map((e) => { const s = e as HTMLSelectElement; return (s.options[s.selectedIndex]?.text || '').trim(); }));
      await app.note(`Mapped header (field per PDF column): ${JSON.stringify(picked)}`);
      expect(picked, 'mapped header: Product Name -> Item Name').toContain('Item Name');
      expect(picked, 'mapped header: Quantity -> Item Qty').toContain('Item Qty');
      // r7 18-Dec: the window text was read before the item rows were drawn (the screenshot shows them) - wait for the rows
      const winText = async () => (await app.page.locator('ngb-modal-window').last().innerText().catch(() => '')).replace(/\s+/g, ' ');
      await expect.poll(winText, { message: `mapped items: ${ITEM}`, timeout: 30_000 }).toContain(ITEM);
      expect(await winText(), 'mapped items: HSN 8471 of the invoice line').toContain('8471');
    });

    await test.step('9. Click Next', async () => {
      await app.click('xpath=(//ngb-modal-window)[last()]//button[contains(normalize-space(),"Next")]', { insideModal: true, note: 'Next' });
      await app.sleep(5);
      await app.screenshot('TC_CPUR_096');
      await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(normalize-space(),"${ITEM}")]`, { note: 'The bill loads into the purchase window' });
      await app.note(`Purchase window Invoice No. after Next: ${await app.page.locator('input[id^="txtentryNo"]').first().inputValue().catch(() => '?')} (Party Bill No. typed: ${billNo})`);
    });
  } finally {
    await app.cleanup(async () => { await pur.leaveBill(app); });
  }
});
