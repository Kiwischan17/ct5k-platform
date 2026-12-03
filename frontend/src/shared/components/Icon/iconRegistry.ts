export const iconRegistry = {
  home: 'home', datasets: 'database', analytics: 'analytics', sectorScoring: 'trending_up',
  esg: 'eco', aiAssistant: 'smart_toy', news: 'newspaper', reports: 'description',
  about: 'info', search: 'search', filter: 'filter_list', upload: 'upload', download: 'download',
  refresh: 'refresh', delete: 'delete', edit: 'edit', add: 'add', copy: 'content_copy',
  barChart: 'bar_chart', lineChart: 'show_chart', pieChart: 'pie_chart', scatterChart: 'scatter_plot',
  table: 'table_chart', calculate: 'calculate', sort: 'sort', validate: 'fact_check',
  calendar: 'calendar_today', success: 'check_circle', warning: 'warning', error: 'error',
  loading: 'progress_activity', help: 'help', lock: 'lock', menu: 'menu', close: 'close',
  settings: 'settings', chevronRight: 'chevron_right', chevronDown: 'expand_more',
  arrowBack: 'arrow_back', externalLink: 'open_in_new'
} as const;
export type IconName = keyof typeof iconRegistry;
