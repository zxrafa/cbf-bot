import type { AdminTab, PublicPage } from '../types/wfcl';

const VALID_ADMIN_TABS: ReadonlySet<string> = new Set<AdminTab>([
  'overview',
  'theme',
  'news',
  'clubs',
  'players',
  'stats',
  'links',
  'admins',
]);

export function parseHashRoute(hash: string): PublicPage {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (!cleaned) {
    return { name: 'home' };
  }

  const [segment, param] = cleaned.split('/');

  switch (segment) {
    case 'news':
      return param ? { name: 'news', articleId: decodeURIComponent(param) } : { name: 'news' };
    case 'stats':
      if (
        param === 'scorers' ||
        param === 'assists' ||
        param === 'goalkeepers' ||
        param === 'overview'
      ) {
        return { name: 'stats', tab: param };
      }
      return { name: 'stats' };
    case 'clubs':
      return param ? { name: 'club', clubId: decodeURIComponent(param) } : { name: 'clubs' };
    case 'players':
      return param ? { name: 'player', playerId: decodeURIComponent(param) } : { name: 'stats' };
    case 'privacy':
      return { name: 'privacy' };
    case 'terms':
      return { name: 'terms' };
    case 'admin':
      if (param && VALID_ADMIN_TABS.has(param)) {
        return { name: 'admin', tab: param as AdminTab };
      }
      return { name: 'admin', tab: 'overview' };
    default:
      return { name: 'home' };
  }
}

export function buildHashRoute(page: PublicPage): string {
  switch (page.name) {
    case 'home':
      return '#/';
    case 'news':
      return page.articleId ? `#/news/${encodeURIComponent(page.articleId)}` : '#/news';
    case 'stats':
      return page.tab ? `#/stats/${page.tab}` : '#/stats';
    case 'clubs':
      return '#/clubs';
    case 'club':
      return `#/clubs/${encodeURIComponent(page.clubId)}`;
    case 'player':
      return `#/players/${encodeURIComponent(page.playerId)}`;
    case 'privacy':
      return '#/privacy';
    case 'terms':
      return '#/terms';
    case 'admin':
      return page.tab && page.tab !== 'overview' ? `#/admin/${page.tab}` : '#/admin';
  }
}
