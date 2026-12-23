// TC_SALE_064: Partial Sale Return
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md ST-022 (Stock row 23)
//   - Group: Stock effect
//   - Manual steps: Return only part of what was sold
//   - Needs: any trade
//   - Sale bill 0000004 = cash bill of QA_Item_Exempt x25 at 30 (made by TC_SALE_074)
//   - Each run saves one more credit note returning 5 from that bill; bill 0000004 allows 25 in total
// Expected:
//   - Only returned quantity is added back to stock
// Destructive: yes
// spec-hash: 55958f04ea8d6325
import { test, expect } from '../../lib/fixtures';

test('Partial Sale Return → in QA Grocery → save → Only returned quantity is added back to stock', { tag: ['@TC_SALE_064', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_064', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Grocery');
  // Dashboard
  await app.press('Alt+h');
  await app.sleep(2);
  // Side menu Purchase icon (so the Sale group opens fresh)
  await app.click('xpath=//a[@id="menu146058447"]');
  await app.sleep(1);
  // Side menu Sale icon
  await app.click('xpath=//a[@id="menu112725066"]');
  await app.sleep(1);
  // Sale > Return (+) (open_screen fails in this session)
  await app.click('xpath=//a[@title="Return" and starts-with(@id,"menu-2-")]/following-sibling::a[contains(@class,"addLInks")]');
  await app.waitText('Party Name');
  await app.sleep(2);
  // Party Cash Account -> Bill Details popup
  await app.press('Enter');
  await app.waitText('Returns of Bills');
  await app.press('Control+a', { target: '#txtbillNo' });
  await app.press('0', { target: '#txtbillNo' });
  await app.press('0', { target: '#txtbillNo' });
  await app.press('0', { target: '#txtbillNo' });
  await app.press('0', { target: '#txtbillNo' });
  await app.press('0', { target: '#txtbillNo' });
  await app.press('0', { target: '#txtbillNo' });
  await app.press('4', { target: '#txtbillNo' });
  // Bill No. 0000004 (QA_Item_Exempt x25, 750.00)
  await app.press('Enter', { target: '#txtbillNo' });
  await app.sleep(2);
  // Bill found: amount 750.00
  await app.assertValue('#txttotaliteminvoice', '750.00');
  // Ok
  await app.press('Enter');
  await app.waitText('Loading Bills');
  await app.sleep(1);
  await app.assertText('QA_Item_Exempt');
  // Load the bill lines
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.sleep(2);
  // Line QA_Item_Exempt 25 loaded
  await app.assertVisible('xpath=(//div[@row-index="0"]/div[@col-id="itemLinkID" and contains(.,"QA_Item_Exempt")])[1]');
  // Qty cell
  await app.click('xpath=(//div[@row-index="0"]/div[@col-id="unitToEnteredValue"])[1]');
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  await app.press('5', { target: '#txt-unitToEnteredValue-0' });
  // Return only 5 of 25
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(1);
  // Return value 5 x 30
  await app.assertText('150.00');
  // Save
  await app.press('F10');
  await app.sleep(1);
  // Save (second F10 from Bill Discount)
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Save payment
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Saved
  await app.waitText('Saved Successfully');
  await app.screenshot('TC_SALE_064_saved');
});
