// TC_COTH_151: Alt+F12 opens the calculator and Esc closes it   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Calculator: Alt+F12 (careportal 304692, 308166); found as in TC_GRBI_200 (an element whose class contains 'calculator'
// or the caption 'Calculator'). The calculator's display is the visible input / display element inside it.
// Sale > Bill: Alt+N opens a new Sale Bill (lib/data/screens.json sale_bill, marker 'Party Name'); an open 'Select Party'
// window is closed with Esc first so the bill itself is the current screen. "Bill data unchanged": the bill number box
// ([formcontrolname="entryNo"], TC_COTH_175) and the Party Name box keep their values.
// QUESTION: closing with Esc is UNVERIFIED in the sheet's sources; asserted as the sheet expects.
// Company: QA GST Billing General (os.COMPANY). Test data: none. Not destructive (the bill is left without saving).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const CALC = 'xpath=(//*[contains(translate(@class,"CALCULATOR","calculator"),"calculator") or normalize-space(text())="Calculator"])[1]';
const BILL_NO = '[formcontrolname="entryNo"]';
const PARTY = '[formcontrolname="ledgerName"]';

test('Alt+F12 opens the calculator and Esc closes it',
  { tag: ['@TC_COTH_151', '@p3', '@utilities', '@shortcut'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_151', createsData: false });
  const page = app.page;
  let billNo = '';
  let party = '';

  await test.step('1. Open Sale > Bill', async () => {
    await app.useCompany(os.COMPANY);
    await os.home(app);
    await app.press('Alt+n', { note: 'Sale > Bill (new bill)' });
    await app.waitText('Party Name');
    await app.sleep(3);
    await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close Select Party: the bill is the current screen' });
    await app.sleep(1);
    billNo = await page.locator(BILL_NO).first().inputValue().catch(() => '');
    party = await page.locator(PARTY).first().inputValue().catch(() => '');
    await app.note(`bill before: no ${billNo}, party ${party}`);
  });

  await test.step('2. Press Alt+F12', async () => {
    await app.press('Alt+F12', { note: 'Calculator (Alt+F12)' });
    await app.sleep(2);
  });

  await test.step('3. Look for the Calculator popup over the bill', async () => {
    await app.assertVisible(CALC, { note: 'the calculator is open' });
    await app.assertText('Party Name', { note: 'over the current screen: the bill is still behind it' });
    await app.screenshot('TC_COTH_151_calc');
  });

  await test.step('4. Type 12*3 and press Enter; read the result', async () => {
    for (const k of ['1', '2', '*', '3']) await app.press(k);
    await app.press('Enter');
    await app.sleep(1);
    const shown = await page.evaluate(() => {
      const calc = [...document.querySelectorAll('*')].find((e) => /calculator/i.test((e as HTMLElement).className?.toString() || '')) as HTMLElement | undefined;
      if (!calc) return '';
      const inputs = [...calc.querySelectorAll('input, textarea')].map((e) => (e as HTMLInputElement).value);
      return [...inputs, calc.innerText || ''].join(' | ');
    });
    await app.note(`calculator shows: ${shown}`);
    expect(shown, '12*3 shows 36').toMatch(/(^|[^\d.])36(\.0+)?([^\d.]|$)/);
  });

  await test.step('5. Press Esc', async () => {
    await app.press('Escape', { note: 'Esc closes the calculator' });
    await app.sleep(1.5);
    await app.assertNotVisible(CALC, { note: 'the calculator is closed' });
  });

  await test.step('6. Check the bill is visible and the cursor is back on it', async () => {
    await app.assertText('Party Name', { note: 'the bill is visible' });
    expect(await page.locator(BILL_NO).first().inputValue().catch(() => ''), 'bill number unchanged').toBe(billNo);
    expect(await page.locator(PARTY).first().inputValue().catch(() => ''), 'party unchanged').toBe(party);
    const inCalc = await page.evaluate(() => !!document.activeElement?.closest('[class*="alculator"]'));
    const onPage = await page.evaluate(() => !!document.activeElement && document.activeElement !== document.body);
    expect(inCalc, 'focus is no longer in the calculator').toBe(false);
    expect(onPage, 'focus returned to a field of the bill').toBe(true);
    await app.screenshot('TC_COTH_151_after');
  });

  await os.home(app);
});
