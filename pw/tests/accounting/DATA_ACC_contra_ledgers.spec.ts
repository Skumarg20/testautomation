// DATA_ACC_contra_ledgers: test data for the Contra cases (TC_ACC_001, 002, 022, 023, 026).
// Why (11-Dec-2026, seen live): the Contra account list shows only cash and bank ledgers, and both QA Chemist and
// QA GST Billing General had only 'Cash Account' there. The cases need a Bank Accounts ledger (and TC_ACC_001/002 a
// second cash ledger, QA_Cash_Contra). Each test below creates its ledger only when it is not there yet, so it can run
// any number of times. Ledger save steps copied from the live-passing tests/sales/TC_CHEM_014.spec.ts
// (Station Others, Mobile, F10, 'Record Saved Successfully'); Account Group from TC_ACC_022's recording.
// Nothing else is changed; the ledgers are kept for the Contra cases.
import { test } from '../../lib/fixtures';
import type { App } from '../../lib/app';

async function ensureLedger(app: App, name: string, groupTyped: string, groupLabel: string) {
  const page = app.page;
  // Ledger list (Alt+L)
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Is it there already? The list search says '<text> Not Found!' when no ledger matches
  await app.fill('input#SearchBox', name);
  await app.sleep(3);
  const missing = await page.getByText(`${name} Not Found!`).isVisible().catch(() => false);
  if (!missing) {
    await app.assertVisible(`xpath=//div[@col-id][normalize-space()="${name}"]`);
    app.log.push(`${name} already exists: kept`);
    return;
  }
  // Create it
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  await app.fill('#txtlegername', name);
  // Account Group
  await app.click('#drpAccountGroup');
  await app.press('Control+a', { target: '#drpAccountGroup' });
  await app.fill('#drpAccountGroup', groupTyped);
  await app.sleep(2);
  await app.click(`xpath=//*[self::li or self::button or self::a][normalize-space()="${groupLabel}"]`);
  await app.sleep(2);
  await app.assertValue('#drpAccountGroup', groupLabel);
  // Station: Others (if the box is shown for this group)
  if (await page.locator('#ddlstation').isVisible().catch(() => false)) {
    await app.click('#ddlstation');
    await app.press('O');
    await app.press('t');
    await app.sleep(1.5);
    await app.click('xpath=//ngb-typeahead-window//button[normalize-space()="Others"]');
  }
  // Mobile (if the box is shown for this group)
  if (await page.locator('#txtMobile').isVisible().catch(() => false)) await app.fill('#txtMobile', '{{mobile}}');
  // Bank Accounts group: 'Account No' in Bank Detail is mandatory (red mark; save refused without it, seen live 11-Dec-2026)
  if (groupLabel === 'Bank Accounts') {
    const acc = (await page.locator('#txtAccountNo').isVisible().catch(() => false))
      ? '#txtAccountNo'
      : 'xpath=(//*[normalize-space(text())="Account No"]/following::input[1])[1]';
    await app.fill(acc, '1234567890');
    await app.assertValue(acc, '1234567890');
  }
  // Save the ledger
  await app.press('F10');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  await app.press('Escape', { optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
}

test('Contra test data → in QA Chemist → create Bank Accounts ledger QA_Bank_Contra if missing → Record Saved Successfully', { tag: ['@DATA_ACC', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'DATA_ACC_CHEM', createsData: true });
  await app.useCompany('QA Chemist');
  await ensureLedger(app, 'QA_Bank_Contra', 'Bank', 'Bank Accounts');
});

test('Contra test data → in QA GST Billing General → create QA_Cash_Contra (Cash-in-Hand) and QA_Bank_Contra (Bank Accounts) if missing → Record Saved Successfully', { tag: ['@DATA_ACC', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'DATA_ACC_BG', createsData: true });
  await app.useCompany('QA GST Billing General');
  await ensureLedger(app, 'QA_Cash_Contra', 'Cash', 'Cash-in-Hand');
  await ensureLedger(app, 'QA_Bank_Contra', 'Bank', 'Bank Accounts');
});
