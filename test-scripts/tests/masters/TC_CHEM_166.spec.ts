// TC_CHEM_166: Centralized Items: an item created in the head office and shared with a branch shows in the branch's bill
// Source: test-cases/trades/trade_chemist_pharma.yaml (manual case); written as a Playwright script on 11-Dec-2026.
// Reviewer remark (TestCase_withRemark.xlsx): "Item should be shared in Branch, then the item will be visible in the
//   branch bill" -> the item is shared with the branch on Create Item (branch selection) before it is looked up there.
//
// STATUS 11-Dec-2026: NOT RUN TO THE END. QA Chemist has no branch (Master > Branch Master > Branch Master List shows
//   only the head office 'QA Chemist (QACH)'), so the test stops at its first check and reports BLOCKED.
//   Needed before it can run: (1) a branch named QA_BR under QA Chemist, (2) QA_BR added to the Studio's list of
//   test companies (the library opens only QA test companies). The two blocks marked UNVERIFIED below are written
//   from the code knowledge base (Create Item has a <multi-branch> branch picker; branches are rows of the
//   Organisation list) and must be checked on the first real run.
// Module: masters   Priority: p2
// Tags: trade:chemist, trade:pharma, branch, masters
// Preconditions:
//   - Company QA Chemist (business type 5) with branch QA_BR; Control Room 'Centralized Items' = Yes (default)
//   - Admin user with rights in the head office and in the branch
//   - Item QA_Itm166_TMP must not exist (the test deletes it at the end)
// Expected:
//   - QA_Itm166_TMP, shared with QA_BR, is offered in the item list of a new Sale Bill in QA_BR without creating it again
// Destructive: yes (creates and deletes QA_Itm166_TMP)
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';

const HEAD_OFFICE = 'QA Chemist';
const BRANCH = 'QA_BR';
const ITEM = 'QA_Itm166_TMP';
const itemRow = `xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="${ITEM}"]]`;

/** Create Item: the mandatory fields (Product, Unit 1st, HSN/SAC, Tax Category, Company), typed the way a user does.
 *  Cursor order seen in QA Chemist on 11-Dec-2026: Unit 1st -> Unit-2 -> Unit in Decimal -> HSN/SAC -> Tax Category -> Company. */
async function fillMandatoryItemFields(app: App, product: string): Promise<void> {
  await app.fill('#txtProduct', product);
  // Unit 1st = PCS
  await app.click('#unit');
  await app.sleep(1);
  for (const ch of 'PCS') await app.press(ch);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  // Unit-2: left empty, Enter; Unit in Decimal: kept, Enter -> the cursor is on HSN/SAC
  await app.assertVisible('#secUnit:focus');
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#deciaml:focus');
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('#hsn:focus');
  // HSN list: Space opens it, Enter takes 12345678 -> the cursor is on Tax Category
  await app.press('Space');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#hsn', '12345678');
  await app.assertVisible('#taxxCategory:focus');
  // Tax Category list: Space opens it, Enter takes one (which GST category does not matter for this case)
  await app.press('Space');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  const tax = await app.readValue('#taxxCategory', 'tax_category');
  if (!app.failed) expect.soft(tax, 'a GST tax category is chosen').toMatch(/^GST/);
  await app.assertVisible('#txtcompName:focus');
  // Company: Space opens Select Agency, Enter takes Others
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertValue('#txtcompName', 'Others');
}

test('Centralized Item Shared With Branch Shows In Branch Bill → QA Chemist Has Branch QA_BR → Centralized Items Yes → Create Item QA_Itm166_TMP In Head Office → Share It With QA_BR → Save → Open Branch QA_BR → New Sale Bill → Search QA_Itm166_TMP → Item Is Offered', { tag: ['@TC_CHEM_166', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_166', createsData: true });
  await app.useCompany(HEAD_OFFICE, { preconds: ['Centralized Items = Yes'] });
  await app.ensureSetting('Centralized Items = Yes', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  // Precondition: the head office has the branch (Master > Branch Master > Branch Master List)
  await app.goto('/companymaster/branchList');
  await app.waitText('Branch Master List');
  await app.sleep(3);
  await app.assertVisible(`xpath=//div[@role="row"][@row-index][contains(normalize-space(.),"${BRANCH}")]`, { note: `branch ${BRANCH} exists under ${HEAD_OFFICE}` });

  // Head office: Master > Inventory Master > Item > Create/F2
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  await fillMandatoryItemFields(app, ITEM);

  // ---- UNVERIFIED (no branch to try it on): share the item with the branch in the branch picker of Create Item
  await app.click('multi-branch');
  await app.sleep(1.5);
  await app.clickText(BRANCH);
  await app.sleep(1);
  await app.screenshot('TC_CHEM_166_branch_selected');
  // ---- end of UNVERIFIED block

  // F10 Save
  await app.click('#btnSave');
  await app.waitText('Do you want to add item Opening', { note: 'Saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);

  // ---- UNVERIFIED (no branch to try it on): open the branch from the Organisation list
  await app.useCompany(BRANCH);
  // ---- end of UNVERIFIED block

  // Branch: new Sale Bill (Alt+N), search the item in Select Item
  await app.press('Alt+n');
  await app.sleep(3);
  // the party list, when it opens by itself: close it (only the item list is needed)
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Party"]]//*[normalize-space()="×"]', { optional: true, insideModal: true, timeoutMs: 4000 });
  await app.sleep(1);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', ITEM, { insideModal: true });
  await app.sleep(3);
  // Expected: the item is offered in the branch without creating it again
  await app.assertNoText(`${ITEM} Not Found!`);
  await app.assertVisible(`xpath=//ngb-modal-window//div[@role="row"][contains(normalize-space(.),"${ITEM}")]`);
  await app.screenshot('TC_CHEM_166');
  await app.cleanup(async () => {
    // Leave the bill without saving
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true, timeoutMs: 3000 });
    await app.sleep(1);
    // Clean-up in the head office: delete the test item
    await app.useCompany(HEAD_OFFICE);
    await app.press('Alt+i');
    await app.sleep(3);
    await app.fill('input[placeholder="Search here.."]', ITEM);
    await app.sleep(3);
    await app.click(itemRow, { optional: true, timeoutMs: 4000 });
    await app.click(`${itemRow}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true, timeoutMs: 4000 });
    await app.waitText('Are you sure you want to delete the selected Record?', { optional: true, timeoutMs: 6000 });
    await app.click('#btnYes', { optional: true, insideModal: true, timeoutMs: 3000 });
    await app.sleep(3);
    await app.assertNotVisible(itemRow);
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
