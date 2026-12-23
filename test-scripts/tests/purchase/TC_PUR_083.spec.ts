// TC_PUR_083: Purchases from another company absent   (P2)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase bill from lib/purchaseSteps.ts (TC_CPUR_061, live 15-Dec-2026); list find (pur.findBill: Date
// Filter + #SearchBox, column partyBillNo / tmp_LedgerName / totaliteminvoice); GSTR-2 (Reports > Statutory Report >
// GSTR-2, Alt+D period, B2B Invoices row, TotalTaxCentralTax) from accounting/TC_COTH_173 (passed 19-Nov-2026).
// QUESTION: the sheet allows GSTR-3B or GSTR-2; GSTR-2 is used (the only one recorded). The B2B row is a summary: the
// proof that company A's input tax is absent is that company B's B2B CGST of today does not move when A's bill is
// saved (read before and after), and the supplier's name is not on B's report.
// Companies: A = QA GST Billing General (os.COMPANY: the sheet's QA GST Computer Hardware has no QA purchase data
// recorded), B = QA Chemist (the sheet's company B).
// Test data the script makes itself: in company A a NEW registered supplier (QA_Supp_PUR_083_<time>, test GSTIN) and
// its purchase bill QA083_<time> (QA_Item_GST12 10 x 100 = 1,120.00) - the sheet's "saved purchase bill" of A.
// Destructive: the bill this run made in company A is deleted at the end (QA companies only).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const A = os.COMPANY;
const B = 'QA Chemist';
const ITEM = 'QA_Item_GST12';
const B2B_CGST = 'xpath=//div[@col-id="TotalTaxCentralTax"][ancestor::div[@row-index=//div[contains(@class,"ag-row")][.//div[@col-id="Particulars"][starts-with(normalize-space(translate(.," "," ")),"B2B Invoices")]]/@row-index]]';

/** A NEW registered supplier: created from Select Party of a purchase bill left unsaved, then given a test GSTIN. */
async function newRegisteredSupplier(app: App, name: string): Promise<void> {
  await pur.newPurchaseBill(app);
  await td.pickOrCreateSupplier(app, name);
  await pur.leaveBill(app);
  await td.ensureSupplierGstin(app, name, '', `AAACQ${String(Date.now()).slice(-4)}R`);
}

/** GSTR-2 of the open company for today; B2B CGST (0 when the company has no B2B row today). */
async function gstr2(app: App, supplier: string): Promise<{ cgst: number; showsSupplier: boolean }> {
  await os.home(app);
  await app.press('Alt+I', { note: 'Item list (a screen with the side menu)' });
  await app.waitText('Item List');
  await app.click('xpath=//a[contains(@class,"menulink")][@title="Reports"]', { note: 'Side menu: Report' });
  await app.clickText('Statutory Report');
  await app.clickText('GSTR-2', { exact: true });
  await app.waitText('Taxable Purchases');
  await app.press('Alt+D', { note: 'Period' });
  await app.waitText('Date Filter');
  await app.fill('input#fromDateFilter', '{today}', { insideModal: true });
  await app.fill('input#toDateFilter', '{today}', { insideModal: true });
  await app.click('#btn-Ok', { insideModal: true });
  await app.sleep(3);
  const has = (await app.page.locator(B2B_CGST).count()) > 0;
  const cgst = has ? os.num(await app.readValue(B2B_CGST, 'b2b_cgst', { note: 'GSTR-2 B2B CGST of today' })) : 0;
  if (!has) await app.note('GSTR-2: no B2B Invoices row today (input tax 0)');
  const showsSupplier = await os.seen(app, supplier);
  await app.screenshot('TC_PUR_083_gstr2');
  await os.home(app);
  return { cgst, showsSupplier };
}

test('Purchases from another company absent → company A (QA GST Billing General): new supplier + purchase 1,120.00 → Purchase > Bill finds it → company B (QA Chemist): the same Invoice No. finds no row, GSTR-2 input tax unchanged and no supplier → back in A the bill is still listed with the same Party and Amount',
  { tag: ['@TC_PUR_083', '@p2', '@purchase', '@company'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_083', createsData: true });
  const supplier = os.freshName('QA_Supp_PUR_083');
  const inv = os.freshName('QA083');
  let saved = false;
  let bBefore = 0;

  // preconditions: company B's input tax of today before; company A has a saved purchase bill (made now)
  await app.useCompany(B);
  bBefore = (await gstr2(app, supplier)).cgst;
  await app.useCompany(A);
  await td.ensureItem(app, ITEM);
  await newRegisteredSupplier(app, supplier);
  await pur.home(app);
  await app.press('Alt+p', { note: 'Alt+P' });
  await app.waitText('Select Party');
  await app.sleep(2);
  await pur.pickParty(app, supplier);
  await pur.billHeader(app, inv);
  await pur.itemLine(app, 0, ITEM, 10, 0, 100);
  const toasts = os.watchToasts(app);
  await pur.savePurchaseBill(app);
  for (let t = 0; t < 20 && !/Purchase Bill saved successfully/i.test(await toasts()); t++) await app.sleep(0.5);
  saved = /Purchase Bill saved successfully/i.test(await toasts());
  expect(saved, `company A's purchase bill ${inv} is saved`).toBe(true);
  await pur.leaveBill(app);

  try {
    await test.step('1. Log in and open company A (QA GST Computer Hardware)', async () => {
      await app.useCompany(A);
    });

    await test.step("2. Open Purchase > Bill; set the date filter to This Week (or the bill's month) and search the noted Invoice No.; note Party and Amount", async () => {
      await pur.findBill(app, inv);
      await app.assertVisible(`${pur.billRow(inv)}[.//div[@col-id="tmp_LedgerName"][normalize-space()="${supplier}"]]`, { note: `Party ${supplier}` });
      await app.assertVisible(`${pur.billRow(inv)}[.//div[@col-id="totaliteminvoice"][contains(.,"1,120.00")]]`, { note: 'Amount 1,120.00' });
    });

    await test.step('3. Switch company to B (QA Chemist) from the company switcher', async () => {
      await app.useCompany(B);
    });

    await test.step('4. Open Purchase > Bill; use the same date filter and search the same Invoice No.', async () => {
      await pur.purchaseBillList(app);
      await app.press('Alt+d', { optional: true, note: 'Date Filter' });
      await app.sleep(1.5);
      await app.click('xpath=//ngb-modal-window//button[normalize-space()="Apply" or normalize-space()="Ok" or normalize-space()="OK"]', { optional: true, insideModal: true, ifText: 'Date Filter' });
      await app.sleep(3);
      await app.press('Escape', { optional: true, ifText: 'Date Filter' });
      await app.fill('#SearchBox >> visible=true', inv.slice(0, 16), { note: `Search ${inv}` });
      await app.sleep(2.5);
      await app.screenshot('TC_PUR_083_company_b_list');
      expect(await app.page.locator(pur.billRow(inv)).count(), "company B's search finds no row for company A's Invoice No.").toBe(0);
    });

    await test.step('5. Open Report > GST > GSTR-3B (or GSTR-2) of company B for the same month and look for the supplier / Invoice No.', async () => {
      const b = await gstr2(app, supplier);
      expect(b.cgst, "company B's input tax of today does not include company A's purchase").toBeCloseTo(bBefore, 2);
      expect(b.showsSupplier, "company A's supplier is not on company B's GSTR-2").toBe(false);
    });

    await test.step('6. Switch back to company A and check the bill is still listed', async () => {
      await app.useCompany(A);
      await pur.findBill(app, inv);
      await app.assertVisible(`${pur.billRow(inv)}[.//div[@col-id="tmp_LedgerName"][normalize-space()="${supplier}"]][.//div[@col-id="totaliteminvoice"][contains(.,"1,120.00")]]`,
        { note: 'Still listed with the same Party and Amount' });
    });
  } finally {
    await app.cleanup(async () => {
      if (saved) {
        await app.useCompany(A);
        const r = await omore.deletePurchaseBill(app, inv);
        expect(r.stillListed, `clean-up: ${inv} deleted`).toBe(false);
      }
      await os.home(app);
    });
  }
});
