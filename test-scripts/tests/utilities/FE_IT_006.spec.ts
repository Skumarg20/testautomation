// FE_IT_006: First sale invoice: choose a GST invoice template with Prev/Next on the Sale Bill list and Set As Default   (P2, Functional)
// Reviewer (templates cases.xlsx, 'Not Proper'): the company was not fixed ('skip if none') and there was no party or item
// data. Corrected steps below, word for word: the test makes its own new company QA_FirstBill_<run> (a company with no sale
// bill is the only place the first-invoice page shows), then one party and one item in it.
// Expected: message 'Set Successfully'; the template chosen with Prev / Next is the preselected format of the Print window
//           for the first bill. Code: app-firstTemplate.component.ts:229-308 (setAsDefault -> PrintTemplate/FirstSaleBilleTemplateSet).
// Live 17-Dec-2026: Organisation List > Create/F2 on the shared QA login answers 'Upgrade Plan Or Add More GSTIN In Add-On'
// (the plan's company/GSTIN limit) instead of the Create Company form. Then the case is SKIPPED as BLOCKED (environment: the
// login's plan), never passed. The Create Company form fields after Create/F2 (compname, bustype; createcompanymaster) were
// not seen live because of that.
// The new company joins the QA test companies (backend/config/extra_companies.json, as the Studio's '+ New company' does),
// so the write guard lets the test work in it.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';
import * as td from '../../lib/testData';
import { ROOT } from '../../lib/config';

const PARTY = 'QA_FB_Party';
const ITEM = 'QA_Item_GST12';   // the item invoiceDesign.saveSaleBill bills (created in the new company)

/** qa_company.add_extra_company: the new company may be written to by tests. */
function addExtraCompany(name: string): void {
  const f = path.join(ROOT, 'backend', 'config', 'extra_companies.json');
  let items: { name: string; by: string; at: string }[] = [];
  try { items = JSON.parse(fs.readFileSync(f, 'utf-8')); } catch { /* none yet */ }
  if (items.some((i) => i.name.toLowerCase() === name.toLowerCase())) return;
  items.push({ name, by: 'FE_IT_006', at: new Date().toISOString().slice(0, 16).replace('T', ' ') });
  fs.writeFileSync(f, JSON.stringify(items, null, 1), 'utf-8');
}

test('First sale invoice template → new company QA_FirstBill_<run> + one party + one item → Sale > Bill → GST Invoice List → Prev / Next → Set As Default → Set Successfully → Create Invoice → party, item, save → Select Format = the chosen template',
  { tag: ['@FE_IT_006', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_006', createsData: true });
  const page = app.page;
  const company = tpl.runName('QA_FirstBill');
  let chosen = '';

  await test.step(`1. Create a new company ${company} with no sale bill, then add one party and one item`, async () => {
    await id.enterCompany(app, tpl.COMPANY);
    await app.click('#dropdownMenuButton', { note: 'Profile icon' });
    await app.click('#switchOnly', { note: 'Switch: Organisation List' });
    await page.waitForURL(/\/user-company/, { timeout: 60000 });
    await app.waitText('Organisation List');
    await app.sleep(2);
    await app.click('xpath=(//button[contains(normalize-space(),"Create")])[1]', { note: 'Create/F2' });
    await app.sleep(4);
    const limit = await page.getByText(/Upgrade Plan Or Add More GSTIN/i).first().isVisible().catch(() => false);
    if (limit) {
      await app.screenshot('FE_IT_006_plan_limit');
      await app.note("BLOCKED: Create/F2 answers 'Upgrade Plan Or Add More GSTIN In Add-On' - the QA login's plan allows no new company");
      await page.keyboard.press('Escape');
      await id.toDashboard(page);
      await app.useCompany(tpl.COMPANY, { noBaseline: true }).catch(() => undefined);
      test.skip(true, "BLOCKED (environment): the QA login's plan allows no new company ('Upgrade Plan Or Add More GSTIN In Add-On'); a new company with no sale bill is the case's precondition");
    }
    await app.waitText('Create Company');
    await app.fill('[formcontrolname="compname"]', company, { note: `Company name ${company}` });
    await app.select('select[formcontrolname="bustype"]', 'Chemist [Pharmacy]', { note: 'Business Type Chemist' });
    // TODO live: the other mandatory fields of Create Company (state, financial year ...) - not seen (plan limit)
    await app.press('F10', { note: 'Save the company' });
    await app.waitText('Organisation List', { note: 'back on the Organisation List: company saved' });
    addExtraCompany(company);
    await id.enterCompany(app, company);
    await td.ensureItem(app, ITEM);
    // the party is made from Select Party of the first bill (step 5), as invoiceDesign.saveSaleBill does (F2 Create Ledger)
  });

  await test.step('2. Go to Sale > Bill', async () => {
    await app.openScreen('sale_list');
    await app.sleep(4);
    await app.assertVisible('#defaultTemplateBtn, button:has-text("Set As Default")', { note: 'the first-invoice template page (GST Invoice List) is shown' });
  });

  await test.step('3. On the GST Invoice List page, view templates using Prev / Next', async () => {
    const name = () => page.locator('xpath=//*[contains(@class,"template") and (self::h4 or self::h5 or self::span or self::label)][normalize-space()]').first().innerText().then((t) => t.trim()).catch(() => '');
    const first = await name();
    await app.click('xpath=//button[contains(normalize-space(.),"Next")]', { note: 'Next' });
    await app.sleep(2);
    const second = await name();
    await app.click('xpath=//button[contains(normalize-space(.),"Prev")]', { note: 'Prev' });
    await app.sleep(2);
    await app.click('xpath=//button[contains(normalize-space(.),"Next")]', { note: 'Next' });
    await app.sleep(2);
    chosen = await name();
    await app.note(`Templates seen: ${first} -> ${second}; chosen ${chosen}`);
    expect(chosen, 'the shown template has a name').not.toBe('');
  });

  await test.step("4. Click 'Set As Default' and check the message 'Set Successfully'", async () => {
    const read = tpl.watchMessages(app);
    await app.click('#defaultTemplateBtn, button:has-text("Set As Default")', { note: 'Set As Default' });
    await app.sleep(3);
    expect(await read(), "message 'Set Successfully'").toMatch(/Set Successfully/i);
  });

  await test.step("5. Click 'Create Invoice', add party and item, save", async () => {
    await app.click('xpath=//button[contains(normalize-space(.),"Create Invoice")]', { note: 'Create Invoice' });
    await app.sleep(3);
    await id.saveSaleBill(app, PARTY, { address1: 'QA Street' }, { qty: '1' });
    await app.waitText('Select Format');
  });

  await test.step("6. Check that the same template is selected in 'Select Format'", async () => {
    const got = await tpl.selectedFormat(page);
    await app.screenshot('FE_IT_006');
    expect(got, 'the template chosen with Prev / Next is preselected for the first bill').toBe(chosen);
    await tpl.leavePrint(app);
  });
});
