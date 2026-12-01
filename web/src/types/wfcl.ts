export type Locale = 'pt-BR' | 'es' | 'en';

export type PlayerPosition = 'GK' | 'DEF' | 'MID' | 'FWD' | 'ALL';

export type NewsCategory = 'news' | 'official';

export type AdminRole = 'super_admin' | 'admin';

export interface ThemeConfig {
  primaryPink: string;
  secondaryPurple: string;
  accentBlue: string;
  bgBase: string;
  surfaceColor: string;
  displayFont: string;
  bodyFont: string;
  neonIntensity: number;
}

export interface SocialLinks {
  discord: string;
  instagram: string;
  twitter: string;
  youtube: string;
  tiktok: string;
  twitch: string;
  email: string;
}

export interface SiteSettings {
  id: 'default';
  leagueName: string;
  leagueShortName: string;
  logoUrl: string | null;
  heroBannerUrl: string | null;
  heroTitle: string;
  heroSubtitle: string;
  heroBadge: string;
  theme: ThemeConfig;
  links: SocialLinks;
  institutionalText: string;
  updatedAt: string;
}

export interface AdminPermissions {
  manageTheme: boolean;
  manageNews: boolean;
  manageClubs: boolean;
  managePlayers: boolean;
  manageStats: boolean;
  manageLinks: boolean;
  manageAdmins: boolean;
}

export interface AdminAccount {
  id: string;
  username: string;
  displayName: string;
  passwordHash: string;
  salt: string;
  role: AdminRole;
  permissions: AdminPermissions;
  active: boolean;
  mustChangePassword: boolean;
  createdAt: string;
}

export type PublicAdminAccount = Omit<AdminAccount, 'passwordHash' | 'salt'>;

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: NewsCategory;
  featured: boolean;
  coverImageUrl: string | null;
  authorName: string;
  publishedAt: string;
  updatedAt: string;
}

export interface Club {
  id: string;
  name: string;
  shortCode: string;
  country: string;
  countryCode: string;
  crestUrl: string | null;
  managerName: string;
  managerPhotoUrl: string | null;
  foundedInfo: string;
  createdAt: string;
}

export interface Player {
  id: string;
  clubId: string;
  name: string;
  nickname: string;
  position: PlayerPosition;
  shirtNumber: number | null;
  nationality: string;
  photoUrl: string | null;
  goals: number;
  assists: number;
  gamesPlayed: number;
  cleanSheets: number;
  updatedAt: string;
}

export interface DatabaseBackup {
  version: number;
  exportedAt: string;
  site_settings: SiteSettings;
  admins: AdminAccount[];
  news: NewsItem[];
  clubs: Club[];
  players: Player[];
}

export type AdminTab =
  | 'overview'
  | 'theme'
  | 'news'
  | 'clubs'
  | 'players'
  | 'stats'
  | 'links'
  | 'admins';

export type PublicPage =
  | { name: 'home' }
  | { name: 'news'; articleId?: string }
  | { name: 'stats'; tab?: 'scorers' | 'assists' | 'goalkeepers' | 'overview' }
  | { name: 'clubs' }
  | { name: 'club'; clubId: string }
  | { name: 'player'; playerId: string }
  | { name: 'privacy' }
  | { name: 'terms' }
  | { name: 'admin'; tab?: AdminTab };
