// TC_GRBI_084: InvoiceFormat (CR 4102): Invoice Template vs Invoice Design decides which print path is used   (P3)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Company QA GST Grocery. Settings (put back by the fixture): Control Room 'Invoice Format' (CR 4102; lookup 1239:
// 1 Invoice Design, 2 Invoice Template) - run 1 Invoice Template, run 2 Invoice Design.
// QUESTION: on 11-Dec-2026 the Control Room row 'Invoice Format' (4102) was NOT on the screen (lib/invoiceTemplateSteps
//   invoiceEngine note); the engine was then read from Manage Invoice Layout > Sale > Bill. The spec follows the sheet
//   (Control Room > Invoice Format) and fails at that step if the row is still missing.
// Test data the script makes itself: one saved sale bill (QA_Party_Debtor, 1 x QA_Item_GST12 at its M.R.P lot), and the
//   custom invoice design QA_ID_Sale_01 for Sale Bill when the company has none (precondition 'at least one custom
//   invoice design exists').
// The lists compared: 'only the invoice templates' = the card names of Invoice Template > Sale Bill (predefined + custom);
//   'only the designed formats' = the Sale Bill report names of Invoice Design (/setup/managetemplate).
// Expected (sheet): Invoice Template: the Format list offers only the invoice templates; Invoice Design: only the
//   designed formats are offered. ('Without Ctrl+F5 the old list may still show' is a note: the spec presses Ctrl+F5.)
// Destructive: saves one sale bill (and maybe one design); changes one setting in the QA company (put back).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const COMPANY = 'QA GST Grocery';
const low = (l: string[]) => l.map((s) => s.trim().toLowerCase()).filter(Boolean);

test('InvoiceFormat (CR 4102): Invoice Template vs Invoice Design decides which print path is used',
  { tag: ['@TC_GRBI_084', '@p3', '@sales', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_084', createsData: true });
  let templates: string[] = [];
  let designs: string[] = [];
  let billNo = '';
  try {
    await test.step('1. Log in and open the company (precondition: the template and design lists; one custom invoice design for Sale Bill)', async () => {
      await id.enterCompany(app, COMPANY);
      await tpl.openTemplates(app, 'Sale Bill');
      await tpl.showMore(app);
      if (!app.failed) templates = [...(await tpl.names(app.page, 'predef')), ...(await tpl.names(app.page, 'custom'))];
      await id.openManageTemplate(app);
      await id.chooseSaleBill(app);
      if (!app.failed && (await id.reportNames(app.page)).filter((n) => n && !/create new|select/i.test(n)).length === 0) {
        await id.ensureDesign(app, id.DESIGN);
        await id.openManageTemplate(app);
        await id.chooseSaleBill(app);
      }
      if (!app.failed) designs = (await id.reportNames(app.page)).filter((n) => n && !/create new|select/i.test(n));
      await app.note(`Invoice templates: [${templates.join(', ')}] | Invoice designs: [${designs.join(', ')}]`);
      await id.toDashboard(app.page);
    });

    await test.step("2-3. On the Dashboard click the Settings (gear) icon; in the 'Dashboard Setting' window, on the 'Control Room' card click 'Configure'; Search 'Invoice Format', set Invoice Template, Save; press Ctrl+F5", async () => {
      await app.setSetting('Invoice Format = Invoice Template');
      await tpl.ctrlF5(app);
    });

    await test.step('4-8. Open Sale > Bill and press Alt+N (new sale bill); Party Name: pick QA_Party_Debtor and press Enter until the cursor reaches the first product cell; Product: type QA_Item_GST12, pick it from the list and take the M.R.P lot in the M.R.P window; Qty: 1, press Enter; Press F10 to save; in Mode Of Payment press F10 / click SAVE', async () => {
      await tpl.groceryBill(app, { qty: 1 });
    });

    await test.step("9-10. The Print window opens after the save: open the 'Format' dropdown; Read the formats offered", async () => {
      if (app.failed) return;
      const offered = await id.printFormats(app.page);
      await app.note(`Invoice Template - Format offers: [${offered.join(', ')}]`);
      await app.screenshot('TC_GRBI_084_template');
      expect(offered.length, 'the Format list offers formats').toBeGreaterThan(0);
      const onlyDesigns = low(designs).filter((d) => !low(templates).includes(d));
      for (const f of low(offered)) {
        expect.soft(low(templates), `Invoice Template: '${f}' is an invoice template`).toContain(f);
        expect.soft(onlyDesigns, `Invoice Template: '${f}' is not an invoice design`).not.toContain(f);
      }
    });

    await test.step('11. Close the Print window and Esc the new bill', async () => {
      await tpl.leavePrint(app);
    });

    await test.step('12. Set Invoice Format = Invoice Design, Save, Ctrl+F5', async () => {
      await app.setSetting('Invoice Format = Invoice Design');
      await tpl.ctrlF5(app);
    });

    await test.step('13. Open the saved bill again and print it (Print window > Format)', async () => {
      const bill = await tpl.latestBill(app, tpl.PARTY);
      billNo = bill.no;
      await tpl.printFromList(app, billNo);
      if (app.failed) return;
      const offered = await id.printFormats(app.page);
      await app.note(`Invoice Design - bill ${billNo} Format offers: [${offered.join(', ')}]`);
      await app.screenshot('TC_GRBI_084_design');
      expect(offered.length, 'the Format list offers formats').toBeGreaterThan(0);
      for (const f of low(offered)) {
        expect.soft(low(designs), `Invoice Design: '${f}' is a designed format`).toContain(f);
      }
      await id.closePrint(app);
    });
  } finally {
    await app.cleanup(async () => {
      await id.closePrint(app);
      await id.leaveSaleBill(app);
      await id.toDashboard(app.page);
    });
  }
});
