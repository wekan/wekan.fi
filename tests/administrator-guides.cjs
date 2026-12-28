'use strict';

// The People pane is a section of the People overview. The application
// uses separate names for a few URL slugs, Markdown files and help keys.
const panes = {
  'Settings/Version': 'version',
  'Settings/Appearance': 'appearance',
  'Settings/Features': 'features',
  'Settings/Feature-Profiles': 'feature-profiles',
  'Settings/Security': 'security',
  'Settings/Activities-and-Notifications': 'activities',
  'Settings/Delete': 'delete',
  'Settings/Announcement': 'announcement',
  'Settings/Translation': 'translation',
  'Settings/PWA': 'pwa',
  'Settings/Global-Webhooks': 'global-webhooks',
  'Settings/Shared-Labels': 'shared-labels',
  'People/E-mail': 'email',
  'People/Notifications': 'notifications',
  'People/Domains': 'domains',
  'People/Organizations': 'organizations',
  'People/Teams': 'teams',
  'People': 'people',
  'People/Locked-Users': 'locked-users',
  'People/Audit-Log': 'audit-log',
  'People/Roles': 'roles',
  'People/Shared-Templates': 'shared-templates',
  'People/Login': 'login',
};
const reports = require('./admin-report-guides.json');
for (const [file, id] of Object.entries(reports)) panes['Problems/' + file] = 'problems-' + id;

const exceptions = {
  appearance: 'Organization administrators see only the colour picker.',
  people: 'Organization administrators see only members of the organizations they manage.',
  organizations: 'Organization administrators see only the organizations they manage.',
};

module.exports = Object.entries(panes).map(([file, id]) => {
  const section = file.split('/')[0].toLowerCase();
  const slug = {
    'shared-labels': 'labels', 'problems-security': 'security-report', 'problems-offices': 'office',
  }[id] || id.replace(/^problems-/, '');
  const labels = [exceptions[id] || 'Site administrators only.'];
  if (['security', 'activities', 'delete', 'announcement'].includes(id)) labels.push('Off by default.');
  if (['problems-broken-cards', 'problems-rules', 'problems-cards', 'problems-boards'].includes(id)) {
    labels.push('Search is case-insensitive.');
  }
  if (['domains', 'problems-cards', 'problems-boards'].includes(id)) labels.push('The pane is read-only.');
  return {
    id, labels,
    page: '/docs/Features/Admin-Panel/' + file + '/',
    route: '/admin/' + section + '/' + slug,
    keys: ['what-it-is', 'how-it-works'].map(part => 'help-admin-' + id + '-' + part + '-description'),
  };
});
