// TC_ABHA_004: Digital menu when ABHA setting is off and Digital has no other child   (P2)
// Source: test-cases/library/abha.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Companies: the 4426-blank chemist company = QA GST Chemist (the sheet allows "a second chemist company"); the
// comparison company = QA Chemist (4426 filled). Field 4426 'Abha Id for pharmacy store' is only READ in both, never
// changed (a free-text box lib/controlRoom cannot set back safely, see tests/sales/TC_CHEM_203).
// QUESTION: is QA GST Chemist's field 4426 blank, and does its Digital menu have no other child (Payment Device off)?
// The Control Room label of the Payment Device setting is not known (tests/utilities/TC_COTH_105), so precondition 3 is
// not read: if Digital is shown in QA GST Chemist the failure message says that precondition 3 may be unmet.
// Menu: found by text as tests/utilities/TC_COTH_105 (ids 92385071021 / 92385071029 per the sheet).
// Test data: none. Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as cr from '../../lib/controlRoom';
import { errText } from '../../lib/errors';

const BLANK_CO = 'QA GST Chemist';
const FILLED_CO = 'QA Chemist';
const DIGITAL = 'xpath=//*[self::a or self::span or self::li or self::div][normalize-space(text())="Digital"] >> visible=true';
const ABHA_MENU = 'xpath=//*[self::a or self::span or self::li or self::div][normalize-space(text())="ABHA" or normalize-space(text())="Abha"] >> visible=true';

async function abhaId(app: App): Promise<string> {
  try {
    return String((await cr.readSetting(app.page, 'Abha Id for pharmacy store')).value ?? '');
  } catch (e) {
    await app.note(`Control Room 'Abha Id for pharmacy store' could not be read: ${errText(e).split('\n')[0]}`);
    throw e;
  }
}

async function freshMenu(app: App): Promise<void> {
  await os.home(app);
  await app.reload({ note: 'F5: the menu is built for this company' });
  await app.waitText('Books From');
  await app.sleep(2);
}

test('Digital menu when ABHA setting is off and Digital has no other child',
  { tag: ['@TC_ABHA_004', '@p2', '@abha', '@menu'] }, async ({ app }) => {
  app.meta({ id: 'TC_ABHA_004', createsData: false });
  const page = app.page;

  await test.step('1. Log in and select the Chemist company whose field 4426 is blank', async () => {
    await app.useCompany(BLANK_CO);
    const v = await abhaId(app);
    await app.note(`${BLANK_CO} Control Room 'Abha Id for pharmacy store' = "${v}"`);
    expect(v.trim(), `precondition: ${BLANK_CO}'s field 4426 'Abha Id for pharmacy store' is blank`).toBe('');
  });

  await test.step('2. Open the left main menu', async () => {
    await freshMenu(app);
  });

  await test.step('3. Look for the "Digital" parent menu', async () => {
    await app.screenshot('TC_ABHA_004_blank');
    await expect(page.locator(ABHA_MENU), 'With 4426 blank: no ABHA menu child').toHaveCount(0);
    await expect(page.locator(DIGITAL),
      'With 4426 blank and no other Digital child: the "Digital" parent menu is not shown at all (an empty Digital must NOT be shown). '
      + 'If Digital is shown, check precondition 3 (no other Digital child such as Payment Device) before calling it a defect').toHaveCount(0);
  });

  await test.step('4. For comparison, switch to QA Chemist (4426 filled) and open the menu again: Digital > ABHA is shown', async () => {
    await app.useCompany(FILLED_CO);
    const v = await abhaId(app);
    await app.note(`${FILLED_CO} Control Room 'Abha Id for pharmacy store' = "${v}"`);
    expect(v.trim(), `${FILLED_CO}'s field 4426 is filled`).not.toBe('');
    await freshMenu(app);
    await app.assertVisible(DIGITAL, { note: 'With 4426 filled: Digital is shown' });
    await app.click(DIGITAL, { note: 'expand Digital' });
    await app.sleep(1.5);
    await app.assertVisible(ABHA_MENU, { note: 'With 4426 filled: Digital has the ABHA child' });
    await app.screenshot('TC_ABHA_004_filled');
  });

  await os.home(app);
});
