// TC_MSTR_164: HSN GST rate fields (cgst, sgst, igst, cess) on the HSN form
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/unit-uqc-hsn-rate-masters.md HS-11 (CODE codekb:MargBooks:screen#bca52e2d)
//   - Group: HSN / SAC master
// Expected:
//   - Create HSN/SAC shows only HSN/SAC Code and HSN/SAC Name; the cgst/sgst/igst/cess controls are not shown (hidden by settings)
// spec-hash: 810ea70c72f4d2b7
import { test, expect } from '../../lib/fixtures';

test('HSN GST rate fields (cgst, sgst, igst, cess) on the HSN form → in QA GST Grocery → go to /mstr/hsn → Create HSN/SAC shows only HSN/SAC Code and HSN/SAC Name; the cgst/sgs…', { tag: ['@TC_MSTR_164', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_164', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Grocery');
  // Master > Inventory Master > HSN/SAC
  await app.goto('/mstr/hsn');
  await app.waitText('HSN/SAC List');
  // Create (F2)
  await app.press('F2');
  await app.waitText('Create HSN/SAC');
  // HSN/SAC Code
  await app.assertVisible('#inphsncode');
  // HSN/SAC Name
  await app.assertVisible('#inphsnname');
  // No CGST/SGST/IGST/Cess fields shown
  await app.assertNotVisible('xpath=//ngb-modal-window//input[contains(@formcontrolname,"gst") or contains(@formcontrolname,"cess") or contains(@id,"gst") or contains(@id,"cess")]');
  await app.screenshot('TC_MSTR_164');
  await app.press('Escape');
});
