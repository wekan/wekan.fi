'use strict';

const root = '/docs/Features/Board-Header/Board-Views/';
const paths = {
  'swimlanes': '../../Swimlanes/README',
  'lists': '../../Lists/README',
  'table': 'Table-View',
  'cal': 'Calendar',
  'calendar-mode': 'Calendar-Mode',
  'multiboard-cal': 'Multi-Board-Calendar',
  'time': 'Time-View',
  'timeline': 'Timeline-View',
  'stats': 'Status',
  'group-by-assignee': 'Group-By-Assignee',
  'gantt': 'Gantt',
  'product-backlog': 'Scrum/Product-Backlog',
  'sprints': 'Scrum/Sprints',
  'sprint-report': 'Scrum/Sprint-Reports',
  'burndown': 'Charts/Burndown-and-Velocity-Chart',
  'roadmap': 'Roadmap',
  'dashboard': 'Charts/Board-Report-Charts',
  'bigboard': 'Bigboard',
  'flow': 'Charts/Flow-Analytics',
  'reports': 'Charts/Board-Reports',
  'map': 'Map-View',
  'geographic-map': 'Geographic-Map',
  '3d': '3D',
  'email': 'Email-View',
  'chat': 'Chat-View',
  'version-control': 'Version-Control-View',
  'column-sets': 'Column-Sets',
  'website': 'Website',
  'shop': 'Shop'
};

module.exports = Object.entries(paths).flatMap(([id, path]) => {
  const page = new URL(path.replace(/\/README$/, '') + '/', 'https://wekan.fi' + root).pathname;
  return [
    {page: root, key: 'help-board-view-' + id + '-what-it-is-description'},
    {page, key: 'help-board-view-' + id + '-how-it-works-description'},
  ];
});
