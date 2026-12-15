// TC_UTIL_097: CRM > Prescription Reminder (/report/crm/prescription/cm-default, chemist company) opens
// Source YAML: test-cases/library/utilities.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: utilities   Priority: p1   Category: SUPPORTING
// Tags: imported, positive, trade:all, hand-written, not-run-yet
// Preconditions:
//   - Source: ai-projects e2e/scenarios/notifications-export.md NE-31 (KB careportal_enriched_v5.csv#d71970a8; CODE-L prescription.reminder.component.ts:230-240, trial.balance.component.html:343-346)
//   - Group: D. Reminders
// Expected:
//   - Grid of due prescriptions with due dates. Send SMS hidden while no row is ticked
// Sources: backend/knowledge/extra/sale_purchase_gst_more.yaml Prescription Reminder (route, Send SMS); NE-31 (prescription.reminder.component.ts:230-240)
import { test, expect } from '../../lib/fixtures';

test('Prescription Reminder opens → QA GST Chemist → /report/crm/prescription/cm-default → Prescription Reminder grid → Send SMS hidden while no row is ticked', { tag: ['@TC_UTIL_097', '@p1', '@utilities'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_097', createsData: false });
  await app.useCompany('QA GST Chemist');
  await app.goto('/report/crm/prescription/cm-default');
  await app.waitText('Prescription Reminder');
  await app.sleep(3);
  // No row ticked: Send SMS not offered
  await app.assertNotVisible('xpath=//button[normalize-space()="Send SMS"]');
  await app.screenshot('TC_UTIL_097');
  await app.cleanup(async () => {
    await app.goto('/dashboard');
  });
});
