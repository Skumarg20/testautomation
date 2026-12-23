// TC_COTH_105: Digital menu shows its ABHA child when the ABHA setting is on   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Setting: Control Room text field 4426 'Abha Id for pharmacy store' is READ (lib/controlRoom readSetting, as
// sales/TC_CHEM_203); the case needs it filled. It is a free-text field: the script never writes it ("save if changed"
// is not done - if it is empty the test fails at step 2 and a person fills it).
// Menu: Jira MBC-806 - the left menu 'Digital' has the children Payment Device and ABHA; it is hidden when both are off.
// QUESTION: the Control Room label of the Payment Device setting is not known, so "Payment Device only if that setting
// is on" is not checked; only 'ABHA' under 'Digital' is asserted.
// Company: QA Chemist (business type 5, the sheet's). Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cr from '../../lib/controlRoom';
import { errText } from '../../lib/errors';

const DIGITAL = 'xpath=(//*[self::a or self::span or self::li or self::div][normalize-space(text())="Digital"])[1]';
const ABHA = 'xpath=(//*[self::a or self::span or self::li or self::div][normalize-space(text())="ABHA" or normalize-space(text())="Abha"])[1]';

test('Digital menu shows its ABHA child when the ABHA setting is on',
  { tag: ['@TC_COTH_105', '@p2', '@utilities', '@abha'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_105', createsData: false });

  await test.step('1. Log in and open QA Chemist', async () => {
    await app.useCompany('QA Chemist');
    await os.home(app);
  });

  await test.step("2. Open Control Room, search 'Abha' and confirm the ABHA id (4426) is filled; save if changed", async () => {
    let value = '';
    try {
      value = (await cr.readSetting(app.page, 'Abha Id for pharmacy store')).value;
    } catch (e) {
      await app.note(`Control Room 'Abha Id for pharmacy store' could not be read: ${errText(e).split('\n')[0]}`);
    }
    await app.note(`Control Room 'Abha Id for pharmacy store' = "${value}"`);
    expect(value.trim(), "the ABHA id (field 4426 'Abha Id for pharmacy store') is filled").not.toBe('');
  });

  await test.step('3. Reload (F5) so the menu is rebuilt', async () => {
    await app.reload({ note: 'F5' });
    await app.waitText('Books From');
    await app.sleep(2);
  });

  await test.step("4. Look at the left menu for 'Digital'", async () => {
    await app.assertVisible(DIGITAL, { note: "'Digital' is shown in the left menu" });
    await app.screenshot('TC_COTH_105_menu');
  });

  await test.step("5. Click 'Digital' to expand it", async () => {
    await app.click(DIGITAL, { note: 'Digital' });
    await app.sleep(1.5);
    await app.assertVisible(ABHA, { note: "expanding it shows 'ABHA'" });
    await app.screenshot('TC_COTH_105_digital');
  });

  await os.home(app);
});
