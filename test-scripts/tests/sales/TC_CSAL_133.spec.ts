// TC_CSAL_133: Operator sees only own drafts, admin sees all drafts
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, draft, permissions, blocked
// Preconditions:
//   - Data: drafts saved by operator A and admin
//   - Manual steps: Sale > Draft as operator A, then as admin
//   - KB: shared-child-components.md 10 (DraftList with userlinkid, isadmin, FromPage Sale; role right Draft/Sale); jira:MBC-12999 (Done: draft functionality according to role right for admin and user), jira:MBC-12711
//   - Open question: re-checked KB - jira:MBC-12999 made drafts follow role rights for admin and user, and MBC-12711 complained that a user's drafts were not visible to admin; the exact visibility rule (admin sees all?) is not written down.
//   - Admin half only: the session user is the company admin; the operator half needs a second user login
// Expected:
//   - Operator sees own drafts only; admin sees all
// spec-hash: d8d39eaa5aca3ede
import { test, expect } from '../../lib/fixtures';

test('Operator sees only own drafts, admin sees all drafts → in QA Computer Hardware → pick QA_Item_GST12 → go to /sale/draft → Operator sees own drafts only; admin sees all', { tag: ['@TC_CSAL_133', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_133', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA Computer Hardware');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // New Sale Bill
  await app.press('Alt+n');
  await app.sleep(5);
  await app.waitText('Select Party');
  await app.sleep(1);
  // Party QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Product cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  await app.sleep(1);
  // Item list
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 7
  await app.fill('#txt-quantity-0', '7', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '7');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0' });
  // Rate 101
  await app.fill('#txt-salePurchaseRate-0', '101', { insideModal: true });
  await app.assertValue('#txt-salePurchaseRate-0', '101');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  // Invoice Value 707.000 (7 x 101)
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"707.000")]');
  // Save As Draft (as the admin user)
  await app.click('xpath=//button[starts-with(@id,"btnDraft")]');
  // App: Bill Saved In Draft
  await app.waitText('Bill Saved In Draft');
  await app.sleep(2);
  await app.cleanup(async () => {
    // Esc: leave the bill (or close a popup/panel)
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of a new empty bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Second bill tab, if any
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    // On the dashboard
    await app.waitText('Net Sale');
  });
  // Sale > Draft
  await app.goto('/sale/draft');
  await app.waitText('Drafts');
  await app.sleep(4);
  // Admin sees the draft (Sale Bill, 707.00)
  await app.assertVisible('xpath=//div[@row-index][contains(.,"Sale Bill")][contains(.,"707.00")]');
  await app.screenshot('TC_CSAL_133');
  await app.cleanup(async () => {
    // Clean-up guard: the row is this run's 707.00 draft
    await app.assertVisible('xpath=//div[@row-index][contains(.,"Sale Bill")][contains(.,"707.00")]');
    // Clean up: delete the draft
    await app.click('xpath=(//div[@row-index][contains(.,"Sale Bill")][contains(.,"707.00")])[1]//div[@col-id="status_name"]//button[contains(@class,"del")]');
    await app.waitText('delete hold bill');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
    // Draft deleted
    await app.assertNotVisible('xpath=//div[@row-index][contains(.,"Sale Bill")][contains(.,"707.00")]');
    await app.press('Alt+H');
    await app.sleep(3);
  });
});
