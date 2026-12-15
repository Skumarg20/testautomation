// TC_SUP_019: Type a description with regex characters (e.g. GST (sale) while suggestions return results
// Source YAML: test-cases/library/support.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: support   Priority: p2
// Tags: imported, negative, app_defect
// Preconditions:
//   - Source: ai-projects e2e/scenarios/support-helpdesk.md SH-19 (create-ticket.component.ts:299-303, :331-337)
//   - Class: a
// Expected:
//   - With regex characters in the description (GST (sale) the suggestions popover renders with readable titles and no error
// Known issue: yes
// spec-hash: 98cf0b2c8368baeb
import { test, expect } from '../../lib/fixtures';

test('Type a description with regex characters (e.g. GST (sale) while suggestions ret… → in QA GST Computer Hardware → With regex characters in the description (GST (sale) the suggestions…', { tag: ['@TC_SUP_019', '@p2', '@support'] }, async ({ app }) => {
  app.meta({ id: 'TC_SUP_019', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Computer Hardware');
  await app.press('Alt+h');
  await app.sleep(3);
  // Header: Help
  await app.click('xpath=//a[@title="Help"]');
  await app.sleep(2);
  // Create support ticket > Raise ticket
  await app.click('xpath=//*[normalize-space(text())="Raise ticket"]');
  await app.waitText('Support Ticket');
  await app.sleep(2);
  // Create/F2 (the ticket is not submitted)
  await app.press('F2');
  await app.waitText('Create Ticket');
  await app.click('#Description', { insideModal: true });
  // Plain text first
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press(' ');
  await app.press('s');
  await app.press('a');
  await app.press('l');
  await app.press('e');
  await app.sleep(4);
  // Suggestions popover lists care-portal titles
  await app.assertVisible('xpath=//ngb-popover-window//li[1]/a[normalize-space()!=""]');
  await app.click('#Description', { insideModal: true });
  await app.press('Control+a');
  await app.press('Delete');
  await app.sleep(2);
  // Text with a regex character: GST (sale
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press(' ');
  await app.press('(');
  await app.press('s');
  await app.press('a');
  await app.press('l');
  await app.press('e');
  await app.sleep(4);
  // The popover still renders
  await app.assertVisible('xpath=//ngb-popover-window');
  await app.screenshot('TC_SUP_019');
  // Its suggestions show their titles
  await app.assertVisible('xpath=//ngb-popover-window//li[1]/a[normalize-space()!=""]');
  await app.cleanup(async () => {
    // Close Create Ticket without saving
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="×"]', { insideModal: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
  });
});
