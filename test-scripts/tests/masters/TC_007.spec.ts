// TC_007: TC_COTH_135 Header shows Pur. Import, Ticket, Help, Settings, Notification, Shortcut, History icons and the books year
// Source YAML: test-cases/saved/TC_007.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: studio, draft-lines
// Preconditions:
//   - Created by overnight-agent | 2026-11-18 03:16
// spec-hash: 83bc20c7c424e12c
import { test, expect } from '../../lib/fixtures';

test('TC_COTH_135 Header shows Pur. Import, Ticket, Help, Settings, Notification, Sho… → open Dashboard', { tag: ['@TC_007', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_007', createsData: false });
  // Open Dashboard
  await app.openScreen('dashboard');
  // Wait 2 seconds
  await app.sleep(2);
  // Verify "Books From"
  await app.assertText('Books From');
  // Verify "Pur. Import"
  await app.assertText('Pur. Import');
  // Verify "Ticket"
  await app.assertText('Ticket');
  // Verify "Help"
  await app.assertText('Help');
  // Verify "Settings"
  await app.assertText('Settings');
  // Verify "Notification"
  await app.assertText('Notification');
  // Verify "Shortcut"
  await app.assertText('Shortcut');
  // Verify "History"
  await app.assertText('History');
});
