// TC_MSTR_165: Changing GST rate HSN-wise (Utilities > Ease of GST)
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, trade:all, blocked
// Preconditions:
//   - Source: ai-projects e2e/scenarios/unit-uqc-hsn-rate-masters.md HS-12 (KB #652cd5f2)
//   - Group: HSN / SAC master
// Expected:
//   - Tenant-wide change, needs "Sure"; out of scope
// Destructive: yes
// spec-hash: 7411612e270870d9
import { test, expect } from '../../lib/fixtures';

test('Changing GST rate HSN-wise (Utilities > Ease of GST) → in QA GST Garment → save → Tenant-wide change, needs "Sure"; out of scope', { tag: ['@TC_MSTR_165', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_165', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA GST Garment');
  await app.press('Alt+h');
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Ease
  await app.fill('input[placeholder="Type to search"]', 'Ease', { insideModal: true });
  await app.sleep(2);
  // Open Other Tools / Ease Of Gst
  await app.click('xpath=//p[normalize-space()="Other Tools / Ease Of Gst"]', { insideModal: true });
  await app.waitText('Ease Of Gst');
  await app.sleep(4);
  // TaxCategory grid with a New Tax Category column
  await app.assertVisible('xpath=//*[normalize-space()="New Tax Category"]');
  // F10 Save (no change made)
  await app.click('#btn-Save');
  // Asks Applicable From / Effective From before applying
  await app.waitText('Effective From');
  await app.screenshot('TC_MSTR_165');
  await app.cleanup(async () => {
    // Close the prompt: nothing applied
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="×"]', { insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
  });
  await app.sleep(2);
});
