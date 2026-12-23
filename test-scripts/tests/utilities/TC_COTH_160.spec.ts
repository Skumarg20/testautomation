// TC_COTH_160: Drug Helpline for an unregistered company shows the PharmaNxt registration form   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Header link: text 'Drug Helpline' (TC_COTH_161 / TC_CHEM_106, passed). Registration form (route /pharmanxt) fields from
// backend/knowledge/extra/masters_b.yaml 'PharmaNxt - Free Drug Helpline (Register)': type (radio), pharmaName,
// pharmaEmail, pharmaMobile, pharmaAddress, pharmaPincode, pharmaContactPerson, pharmaSearchWithin (form control names
// from code; a field is found by formcontrolname / id / name). Item search screen = the 'Find Item' box #SearchBox.
// "Nothing is saved": no request to PharmaNxt RegistrationV3 (the register call) while the form is open and closed.
// QUESTION: the sheet's company QA Chemist must be NEVER registered with PharmaNxt; QA GST Chemist and QA GST Pharma
// Distribution are registered (their Drug Helpline opens the item list live). If QA Chemist is registered too, the
// case needs an unregistered chemist QA company - the script fails at step 3 then (it never registers one: OTP).
// Not destructive: the OTP button is never pressed, the form is closed with Esc.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const field = (ctl: string) => `xpath=(//*[@formcontrolname="${ctl}" or @id="${ctl}" or @name="${ctl}"])[1]`;
const FIELDS: [string, string][] = [
  ['pharmacy type', 'type'], ['name', 'pharmaName'], ['contact person', 'pharmaContactPerson'], ['mobile', 'pharmaMobile'],
  ['e-mail', 'pharmaEmail'], ['address', 'pharmaAddress'], ['pincode', 'pharmaPincode'], ['search radius', 'pharmaSearchWithin'],
];

test('Drug Helpline for an unregistered company shows the PharmaNxt registration form',
  { tag: ['@TC_COTH_160', '@p2', '@utilities', '@drug_helpline'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_160', createsData: false });

  await test.step("1. Click the 'Drug Helpline' icon in the header (route /pharmanxt)", async () => {
    await app.useCompany('QA Chemist');
    await os.home(app);
    await app.watchRequests('RegistrationV3');
    await app.clickText('Drug Helpline', { note: 'Header: Drug Helpline' });
  });

  await test.step('2. Wait for the registration check', async () => {
    await app.sleep(5);
    expect(app.page.url(), 'the PharmaNxt page (/pharmanxt) is open').toMatch(/\/pharmanxt/i);
  });

  await test.step('3. Read the registration form fields', async () => {
    await app.screenshot('TC_COTH_160_form');
    for (const [name, ctl] of FIELDS) await app.assertVisible(field(ctl), { note: `registration form: ${name}` });
    await app.assertVisible('xpath=(//*[self::button or self::a or self::span or self::label][contains(translate(normalize-space(.),"GETMYLOCATION","getmylocation"),"get my location")])[1]', { note: "'get my location'" });
    await app.assertVisible('xpath=(//button[contains(translate(normalize-space(.),"otp","OTP"),"OTP")])[1]', { note: 'an OTP button' });
    // item search screen is not shown before registration
    await app.assertNotVisible('#SearchBox', { note: "no 'Find Item' search box before registration" });
    expect(app.page.url(), 'not the item list route').not.toMatch(/pharmanxt-item-list/i);
  });

  await test.step('4. Do not click OTP', async () => {
    await app.note('OTP is not clicked (the sheet forbids it)');
  });

  await test.step('5. Close the form without saving', async () => {
    await app.press('Escape', { note: 'Esc: close without saving' });
    await app.sleep(2);
    await app.click('xpath=(//ngb-modal-window//button[normalize-space()="No" or @id="btnNo"])[1]', { optional: true, insideModal: true, note: "Don't save (when asked)" });
    await app.assertRequests('RegistrationV3 == 0', { note: 'nothing is saved: no PharmaNxt registration call' });
  });

  await os.home(app);
});
