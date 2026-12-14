// FE_ID_018: Reopening a saved custom design shows exactly the saved layout settings
// Source: Downloads/invoice_design_2_reviewed.xlsx (reviewer: "No change - same as Steps")
// Module: utilities (Invoice Designer / Invoice Template)   Priority: p1   Type: Functional
// Preconditions: custom design QA_ID_FullPage_Copy2 with title 'QA Tax Invoice', HSN/SAC hidden (FE_ID_016, FE_ID_017) and
//                General font 12, Company font 14, Party font 11, Footer font 9 (set and saved by the set-up below)
// Expected: every setting shows the saved value when the design is opened again
// Note: in QA GST Chemist the Party tab is named 'Patient' (tab pane #patient).
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';

const NAME = 'QA_ID_FullPage_Copy2';
const FONTS: [string, string, string][] = [['General', '#general', '12'], ['Company', '#company', '14'], ['Party', '#patient', '11'], ['Footer', '#footer', '9']];

test('Reopen a saved custom design → Invoice Template → Sale Bill → pencil on QA_ID_FullPage_Copy2 → title QA Tax Invoice, HSN/SAC unticked, Font Size General 12, Company 14, Party 11, Footer 9 all as saved',
  { tag: ['@FE_ID_018', '@p1', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_018', createsData: true });
  const page = app.page;
  const m = 'ngb-modal-window ';
  await id.enterCompany(app);

  // Precondition: the design holds the font sizes of the test data
  await id.openSaleBillTemplates(app);
  expect(await id.customNames(page), `precondition: custom design ${NAME} exists (FE_ID_017)`).toEqual(expect.arrayContaining([expect.stringMatching(new RegExp(`^${NAME}$`, 'i'))]));
  await id.customCard(page, NAME).locator('a[title="Customise"]').click();
  await id.waitEditor(app);
  for (const [tab, pane, size] of FONTS) {
    await page.locator(`${m}a[href="${pane}"]`).click();
    await app.sleep(1);
    await page.locator(`${m}${pane} select[name="fontSize"]`).selectOption({ label: size });
    await app.note(`set-up: ${tab} Font Size = ${size}`);
  }
  await id.saveTemplateAs(app, NAME);
  await app.waitText('Template Saved Successfully');
  await expect(page.locator(`${m}input[name="myTitle"]`)).toBeHidden({ timeout: 20000 });

  // 1. Invoice Template > Sale Bill (opened fresh)
  await app.goto('/dashboard');
  await id.openSaleBillTemplates(app);

  // 2. Pencil on QA_ID_FullPage_Copy2
  await id.customCard(page, NAME).locator('a[title="Customise"]').click();
  await id.waitEditor(app);

  // 3. Each tab: title text, HSN/SAC tick, Font Size of General, Company, Party and Footer
  await expect(page.locator(`${m}input[name="myTitle"]`), 'Title Text').toHaveValue(/^QA Tax Invoice$/i);
  await page.locator(`${m}a[href="#itemtable"]`).click();
  await expect(page.locator(`${m}[id="cus_hsn-control"]`), 'HSN/SAC').not.toBeChecked();
  for (const [tab, pane, size] of FONTS) {
    await page.locator(`${m}a[href="${pane}"]`).click();
    await app.sleep(1);
    const shown = await page.locator(`${m}${pane} select[name="fontSize"]`).evaluate((e) => (e as HTMLSelectElement).selectedOptions[0]?.text.trim());
    expect.soft(shown, `${tab} Font Size`).toBe(size);
  }
  await app.screenshot('FE_ID_018');
  await id.closeEditor(app);
});
