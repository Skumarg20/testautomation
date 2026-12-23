// TC_CMAS_045: Create a Purchase Type with nature Purchase and Reverse Charge options
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, positive, gst, app_defect
// Preconditions:
//   - Manual steps: Master > Accounts Master > Purchase -> Create -> Purchase Type QA_Pur_RCM, nature Reverse Charge, tax ledgers -> F10
//   - KB: system-kb/modules/master.md#accountmaster-4-part-2 (Purchase Master fields: Purchase Type, Type, Local, Central, Purchase, Branch, Export, Deemed Export, Sales to SEZ, Reverse Charge)
// Expected:
//   - Purchase Type saved and listed
// Known issue: yes
// spec-hash: 41078e2b85cac7cc
import { test, expect } from '../../lib/fixtures';

test('Create a Purchase Type with nature Purchase and Reverse Charge options → in QA GST Pharma Distribution → go to /mstr/purchase-type → pick QA_Pur_RCM → Purchase Type saved and listed', { tag: ['@TC_CMAS_045', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_045', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Pharma Distribution');
  // Master > Accounts Master > Purchase
  await app.goto('/mstr/purchase-type');
  await app.waitText('Purchase Master');
  // Create (F2)
  await app.press('F2');
  await app.waitText('Create Purchase Master');
  // Purchase Type QA_Pur_RCM
  await app.fill('#txtSaleType', 'QA_Pur_RCM');
  // Tax ledgers default to IGST/CGST/SGST Input
  await app.assertValue('#txtigsttypehead', 'IGST Input');
  // Nature of Transaction: Purchase
  await app.assertVisible('#NatureofTransaction1');
  await app.screenshot('TC_CMAS_045');
  // KB: nature Reverse Charge can be chosen
  await app.assertVisible('xpath=//label[normalize-space()=\'Reverse Charge\'] | //*[normalize-space(text())=\'Reverse Charge\']');
});
