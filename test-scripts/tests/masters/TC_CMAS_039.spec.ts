// TC_CMAS_039: Create a Sale Type with local and central ledgers and tax percentages
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p1
// Tags: trade:all, positive, gst, passed
// Preconditions:
//   - Manual steps: Sale -> Create -> Sales Type QA_Sale_18, short name QAS18, local and central sale ledgers, IGST 18 / CGST 9 / SGST 9 tax ledgers, taxability Taxable -> F10
//   - KB: ledger-and-account-masters.md#4-12 (binds a type of sale to tax percentages and ledger postings)
// Expected:
//   - Sale Type saved and listed; it is offered in the item master Tax Category / bill sale type lists
// Destructive: yes
// spec-hash: 9f9c5c41a85d231e
import { test, expect } from '../../lib/fixtures';

test('Create a Sale Type with local and central ledgers and tax percentages → in QA GST Chemist → pick QA_Sale_18 → save → Sale Type saved and listed; it is offered in the item master Tax Cate…', { tag: ['@TC_CMAS_039', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_039', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+h');
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Sale
  await app.fill('input[placeholder="Type to search"]', 'Sale', { insideModal: true });
  await app.sleep(2);
  // Open Master / Accounts Master / Sale
  await app.click('xpath=//p[normalize-space()="Master / Accounts Master / Sale"]', { insideModal: true });
  await app.waitText('Sale Master');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Sale Master');
  await app.sleep(2);
  // Sales Type QA_Sale_18 (the form has no separate short-name field)
  await app.fill('#txtSaleType', 'QA_Sale_18');
  // Local sale ledger: Sales
  await app.assertValue('#txtlocal', 'Sales');
  // Central sale ledger: Sales
  await app.assertValue('#txtcentral', 'Sales');
  // Taxability: Taxable
  await app.click('xpath=//label[@for="Taxability1"]');
  await app.click('#txtigst');
  await app.press('Control+a');
  // IGST 18
  await app.press('1');
  await app.press('8');
  await app.press('Tab');
  await app.sleep(1);
  // CGST 9 filled from IGST (field locked)
  await app.assertValue('#txtcgst', '9.00');
  // SGST 9
  await app.assertValue('#txtsgst', '9.00');
  await app.assertValue('#txtigsttypehead', 'IGST Output');
  await app.assertValue('#txtcgsttypehead', 'CGST Output');
  await app.assertValue('#txtsgsttypehead', 'SGST Output');
  // F10 Save
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]');
  await app.waitText('Record Saved Successfully');
  await app.sleep(3);
  // Listed: QA_Sale_18 IGST 18 / CGST 9 / SGST 9
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_Sale_18"]][.//div[normalize-space()="18.00"]][.//div[normalize-space()="9.00"]]');
  await app.screenshot('TC_CMAS_039');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Product (the item is not saved)
  await app.fill('#txtProduct', 'QA_HSNPICK_TMP');
  // Unit 1st
  await app.click('#unit');
  await app.sleep(1);
  // Type PCS
  await app.press('P');
  await app.press('C');
  await app.press('S');
  await app.sleep(2);
  // Take PCS
  await app.press('Enter');
  await app.sleep(1);
  await app.assertValue('#unit', 'PCS');
  // Unit-2
  await app.press('Enter');
  await app.sleep(1);
  // Unit in Decimal
  await app.press('Enter');
  await app.sleep(1);
  // Cursor on HSN/SAC
  await app.assertVisible('#hsn:focus');
  // SpaceBar opens the HSN list
  await app.press('Space');
  await app.sleep(2);
  // Existing HSN 12345678 (used by the QA items) is offered
  await app.assertVisible('xpath=//*[normalize-space()="12345678"][not(self::input)]');
  await app.assertVisible('xpath=//*[normalize-space()="F2 - Create New"]');
  // Pick it
  await app.press('Enter', { note: 'Pick it' });
  await app.sleep(1.5);
  // Selected HSN fills the field
  await app.assertValue('#hsn', '12345678');
  // Cursor on Tax Category
  await app.assertVisible('#taxxCategory:focus');
  // Type QA_S in Tax Category
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('S');
  await app.sleep(2);
  // The new sale type is offered as Tax Category
  await app.assertVisible('xpath=//*[normalize-space()="QA_Sale_18"][not(self::input)]');
  await app.screenshot('TC_CMAS_039_item');
  // Escape closes the list and the unsaved item form
  await app.press('Escape');
  // Close the item form without saving (Escape usually closed it already)
  await app.click('xpath=//button[contains(normalize-space(.),"Esc")][contains(normalize-space(.),"Close")]', { optional: true, insideModal: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(3);
    // Mouse over the side menu
    await app.hover('#lft-dropdown');
    await app.sleep(1);
    // Menu search: Sale
    await app.fill('input[placeholder="Type to search"]', 'Sale', { insideModal: true });
    await app.sleep(2);
    // Open Master / Accounts Master / Sale
    await app.click('xpath=//p[normalize-space()="Master / Accounts Master / Sale"]', { insideModal: true });
    await app.waitText('Sale Master');
    await app.sleep(2);
    // Click the QA_Sale_18 row
    await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Sale_18"]]');
    // Delete it (clean-up so the case can run again)
    await app.click('xpath=//div[@role="row"][.//div[normalize-space()="QA_Sale_18"]]//button[starts-with(@id,"Griddeletetbtn")]');
    await app.waitText('Are you sure you want to delete');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
    await app.assertNotVisible('xpath=//div[@role="row"][.//div[normalize-space()="QA_Sale_18"]]');
  });
});
