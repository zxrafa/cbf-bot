import type {
  AdminAccount,
  AdminPermissions,
  AdminRole,
  Club,
  NewsCategory,
  NewsItem,
  Player,
  PlayerPosition,
  PublicAdminAccount,
  SiteSettings,
} from '../types/wfcl';
import {
  generateId,
  generateSalt,
  hashPassword,
  sanitizeEmail,
  sanitizeExternalUrl,
  verifyPassword,
} from './crypto';
import { dbDelete, dbGet, dbGetAll, dbPut, STORES } from './database';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 'default',
  leagueName: 'Comunidade Brasileira de Futebol',
  leagueShortName: 'CBF',
  logoUrl: null,
  heroBannerUrl: null,
  heroTitle: 'COMUNIDADE BRASILEIRA DE FUTEBOL',
  heroSubtitle:
    'A casa oficial da confederação. Acompanhe clubes filiados, elencos, estatísticas oficiais e comunicados da diretoria.',
  heroBadge: '',
  theme: {
    primaryPink: '#FACC15',
    secondaryPurple: '#002776',
    accentBlue: '#FACC15',
    bgBase: '#060A12',
    surfaceColor: '#0B1220',
    displayFont: 'Barlow Condensed',
    bodyFont: 'Plus Jakarta Sans',
    neonIntensity: 0.25,
  },
  links: {
    discord: '',
    instagram: '',
    twitter: '',
    youtube: '',
    tiktok: '',
    twitch: '',
    email: '',
  },
  institutionalText:
    'Comunidade Brasileira de Futebol (CBF). Portal oficial de competição, estatísticas, clubes filiados e regulamento da confederação.',
  updatedAt: new Date().toISOString(),
};

const FULL_PERMISSIONS: AdminPermissions = {
  manageTheme: true,
  manageNews: true,
  manageClubs: true,
  managePlayers: true,
  manageStats: true,
  manageLinks: true,
  manageAdmins: true,
};

export function toPublicAdmin(admin: AdminAccount): PublicAdminAccount {
  return {
    id: admin.id,
    username: admin.username,
    displayName: admin.displayName,
    role: admin.role,
    permissions: { ...admin.permissions },
    active: admin.active,
    mustChangePassword: admin.mustChangePassword,
    createdAt: admin.createdAt,
  };
}

/**
 * Clean initial bootstrap:
 * - Creates default site_settings if absent
 * - Creates initial master admin ('admin' / 'CBFadmin', hashed with SHA-256 + salt) if admins store is empty
 * - Leaves news, clubs, and players strictly EMPTY (0 records)
 */
export async function bootstrapDatabase(): Promise<void> {
  const existingSettings = await dbGet<SiteSettings>(STORES.SITE_SETTINGS, 'default');
  if (!existingSettings) {
    await dbPut<SiteSettings>(STORES.SITE_SETTINGS, {
      ...DEFAULT_SITE_SETTINGS,
      updatedAt: new Date().toISOString(),
    });
  }

  const existingAdmins = await dbGetAll<AdminAccount>(STORES.ADMINS);
  if (existingAdmins.length === 0) {
    const salt = generateSalt();
    const passwordHash = await hashPassword('CBFadmin', salt);
    const masterAdmin: AdminAccount = {
      id: generateId(),
      username: 'admin',
      displayName: 'Diretoria CBF',
      passwordHash,
      salt,
      role: 'super_admin',
      permissions: { ...FULL_PERMISSIONS },
      active: true,
      mustChangePassword: true,
      createdAt: new Date().toISOString(),
    };
    await dbPut<AdminAccount>(STORES.ADMINS, masterAdmin);
  }
}

/* ==================== SETTINGS REPOSITORY ==================== */

export const settingsRepository = {
  async get(): Promise<SiteSettings> {
    const record = await dbGet<SiteSettings>(STORES.SITE_SETTINGS, 'default');
    return record ?? { ...DEFAULT_SITE_SETTINGS };
  },

  async save(patch: Partial<Omit<SiteSettings, 'id'>>): Promise<SiteSettings> {
    const current = await this.get();
    const nextLinks = patch.links
      ? {
          discord: sanitizeExternalUrl(patch.links.discord),
          instagram: sanitizeExternalUrl(patch.links.instagram),
          twitter: sanitizeExternalUrl(patch.links.twitter),
          youtube: sanitizeExternalUrl(patch.links.youtube),
          tiktok: sanitizeExternalUrl(patch.links.tiktok),
          twitch: sanitizeExternalUrl(patch.links.twitch),
          email: sanitizeEmail(patch.links.email),
        }
      : current.links;

    const updated: SiteSettings = {
      ...current,
      ...patch,
      id: 'default',
      theme: patch.theme ? { ...current.theme, ...patch.theme } : current.theme,
      links: nextLinks,
      updatedAt: new Date().toISOString(),
    };
    return dbPut<SiteSettings>(STORES.SITE_SETTINGS, updated);
  },
};

/* ==================== ADMINS REPOSITORY ==================== */

export const adminsRepository = {
  async listPublic(): Promise<PublicAdminAccount[]> {
    const all = await dbGetAll<AdminAccount>(STORES.ADMINS);
    return all
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map(toPublicAdmin);
  },

  async getPublicById(id: string): Promise<PublicAdminAccount | null> {
    const found = await dbGet<AdminAccount>(STORES.ADMINS, id);
    return found ? toPublicAdmin(found) : null;
  },

  async authenticate(username: string, password: string): Promise<PublicAdminAccount | null> {
    const normalized = username.trim().toLowerCase();
    const all = await dbGetAll<AdminAccount>(STORES.ADMINS);
    const candidate = all.find((a) => a.username.toLowerCase() === normalized);
    if (!candidate || !candidate.active) {
      return null;
    }
    const valid = await verifyPassword(password, candidate.salt, candidate.passwordHash);
    return valid ? toPublicAdmin(candidate) : null;
  },

  async create(input: {
    username: string;
    displayName: string;
    password: string;
    role: AdminRole;
    permissions: AdminPermissions;
  }): Promise<PublicAdminAccount> {
    const username = input.username.trim().toLowerCase();
    if (username.length < 3) {
      throw new Error('USERNAME_TOO_SHORT');
    }
    if (input.password.length < 6) {
      throw new Error('PASSWORD_TOO_SHORT');
    }

    const existing = await dbGetAll<AdminAccount>(STORES.ADMINS);
    if (existing.some((a) => a.username.toLowerCase() === username)) {
      throw new Error('USERNAME_EXISTS');
    }

    const salt = generateSalt();
    const passwordHash = await hashPassword(input.password, salt);
    const created: AdminAccount = {
      id: generateId(),
      username,
      displayName: input.displayName.trim() || username,
      passwordHash,
      salt,
      role: input.role,
      permissions:
        input.role === 'super_admin' ? { ...FULL_PERMISSIONS } : { ...input.permissions },
      active: true,
      mustChangePassword: false,
      createdAt: new Date().toISOString(),
    };
    await dbPut<AdminAccount>(STORES.ADMINS, created);
    return toPublicAdmin(created);
  },

  async update(
    id: string,
    patch: {
      displayName?: string;
      role?: AdminRole;
      permissions?: AdminPermissions;
      active?: boolean;
      newPassword?: string;
    }
  ): Promise<PublicAdminAccount> {
    const all = await dbGetAll<AdminAccount>(STORES.ADMINS);
    const current = all.find((a) => a.id === id);
    if (!current) {
      throw new Error('ADMIN_NOT_FOUND');
    }

    const nextRole = patch.role ?? current.role;
    const nextActive = patch.active ?? current.active;
    const nextPermissions =
      nextRole === 'super_admin'
        ? { ...FULL_PERMISSIONS }
        : patch.permissions ?? current.permissions;

    const isCurrentlyMaster =
      current.active && current.role === 'super_admin' && current.permissions.manageAdmins;
    const willRemainMaster =
      nextActive && nextRole === 'super_admin' && nextPermissions.manageAdmins;

    if (isCurrentlyMaster && !willRemainMaster) {
      const otherActiveMasters = all.filter(
        (a) =>
          a.id !== id &&
          a.active &&
          a.role === 'super_admin' &&
          a.permissions.manageAdmins
      );
      if (otherActiveMasters.length === 0) {
        throw new Error('LAST_SUPER_ADMIN_PROTECTED');
      }
    }

    let passwordHash = current.passwordHash;
    let salt = current.salt;
    let mustChangePassword = current.mustChangePassword;

    if (patch.newPassword && patch.newPassword.length > 0) {
      if (patch.newPassword.length < 6) {
        throw new Error('PASSWORD_TOO_SHORT');
      }
      salt = generateSalt();
      passwordHash = await hashPassword(patch.newPassword, salt);
      mustChangePassword = false;
    }

    const updated: AdminAccount = {
      ...current,
      displayName: patch.displayName?.trim() || current.displayName,
      role: nextRole,
      permissions: nextPermissions,
      active: nextActive,
      passwordHash,
      salt,
      mustChangePassword,
    };

    await dbPut<AdminAccount>(STORES.ADMINS, updated);
    return toPublicAdmin(updated);
  },

  async changeOwnPassword(
    id: string,
    currentPassword: string,
    newPassword: string
  ): Promise<PublicAdminAccount> {
    const existing = await dbGet<AdminAccount>(STORES.ADMINS, id);
    if (!existing) {
      throw new Error('ADMIN_NOT_FOUND');
    }
    const valid = await verifyPassword(currentPassword, existing.salt, existing.passwordHash);
    if (!valid) {
      throw new Error('INVALID_CURRENT_PASSWORD');
    }
    if (newPassword.length < 6) {
      throw new Error('PASSWORD_TOO_SHORT');
    }
    const salt = generateSalt();
    const passwordHash = await hashPassword(newPassword, salt);
    const updated: AdminAccount = {
      ...existing,
      salt,
      passwordHash,
      mustChangePassword: false,
    };
    await dbPut<AdminAccount>(STORES.ADMINS, updated);
    return toPublicAdmin(updated);
  },

  async remove(id: string): Promise<void> {
    const all = await dbGetAll<AdminAccount>(STORES.ADMINS);
    const target = all.find((a) => a.id === id);
    if (!target) {
      return;
    }
    if (target.active && target.role === 'super_admin' && target.permissions.manageAdmins) {
      const otherActiveMasters = all.filter(
        (a) =>
          a.id !== id &&
          a.active &&
          a.role === 'super_admin' &&
          a.permissions.manageAdmins
      );
      if (otherActiveMasters.length === 0) {
        throw new Error('LAST_SUPER_ADMIN_PROTECTED');
      }
    }
    await dbDelete(STORES.ADMINS, id);
  },
};

/* ==================== NEWS REPOSITORY ==================== */

export const newsRepository = {
  async list(): Promise<NewsItem[]> {
    const all = await dbGetAll<NewsItem>(STORES.NEWS);
    return all.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  },

  async save(input: {
    id?: string;
    title: string;
    summary: string;
    content: string;
    category: NewsCategory;
    featured: boolean;
    coverImageUrl: string | null;
    authorName: string;
    publishedAt?: string;
  }): Promise<NewsItem> {
    const now = new Date().toISOString();
    const existing = input.id ? await dbGet<NewsItem>(STORES.NEWS, input.id) : undefined;
    const item: NewsItem = {
      id: existing?.id ?? generateId(),
      title: input.title.trim(),
      summary: input.summary.trim(),
      content: input.content.trim(),
      category: input.category,
      featured: Boolean(input.featured),
      coverImageUrl: input.coverImageUrl,
      authorName: input.authorName.trim() || 'CBF',
      publishedAt: input.publishedAt || existing?.publishedAt || now,
      updatedAt: now,
    };
    return dbPut<NewsItem>(STORES.NEWS, item);
  },

  async remove(id: string): Promise<void> {
    await dbDelete(STORES.NEWS, id);
  },
};

/* ==================== CLUBS REPOSITORY ==================== */

export const clubsRepository = {
  async list(): Promise<Club[]> {
    const all = await dbGetAll<Club>(STORES.CLUBS);
    return all.sort((a, b) => a.name.localeCompare(b.name));
  },

  async save(input: {
    id?: string;
    name: string;
    shortCode: string;
    country: string;
    countryCode: string;
    crestUrl: string | null;
    managerName: string;
    managerPhotoUrl: string | null;
    foundedInfo: string;
  }): Promise<Club> {
    const existing = input.id ? await dbGet<Club>(STORES.CLUBS, input.id) : undefined;
    const club: Club = {
      id: existing?.id ?? generateId(),
      name: input.name.trim(),
      shortCode: input.shortCode.trim().toUpperCase().slice(0, 4),
      country: input.country.trim(),
      countryCode: input.countryCode.trim().toUpperCase().slice(0, 2),
      crestUrl: input.crestUrl,
      managerName: input.managerName.trim(),
      managerPhotoUrl: input.managerPhotoUrl,
      foundedInfo: input.foundedInfo.trim(),
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    return dbPut<Club>(STORES.CLUBS, club);
  },

  async removeWithCascade(id: string): Promise<void> {
    const allPlayers = await dbGetAll<Player>(STORES.PLAYERS);
    const clubPlayers = allPlayers.filter((p) => p.clubId === id);
    for (const player of clubPlayers) {
      await dbDelete(STORES.PLAYERS, player.id);
    }
    await dbDelete(STORES.CLUBS, id);
  },
};

/* ==================== PLAYERS REPOSITORY ==================== */

export const playersRepository = {
  async list(): Promise<Player[]> {
    const all = await dbGetAll<Player>(STORES.PLAYERS);
    return all.sort((a, b) => a.name.localeCompare(b.name));
  },

  async save(input: {
    id?: string;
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
  }): Promise<Player> {
    const existing = input.id ? await dbGet<Player>(STORES.PLAYERS, input.id) : undefined;
    const clampNonNegative = (n: number): number =>
      Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;

    const player: Player = {
      id: existing?.id ?? generateId(),
      clubId: input.clubId,
      name: input.name.trim(),
      nickname: input.nickname.trim(),
      position: input.position,
      shirtNumber:
        input.shirtNumber !== null && Number.isFinite(input.shirtNumber)
          ? Math.max(1, Math.min(99, Math.floor(input.shirtNumber)))
          : null,
      nationality: input.nationality.trim(),
      photoUrl: input.photoUrl,
      goals: clampNonNegative(input.goals),
      assists: clampNonNegative(input.assists),
      gamesPlayed: clampNonNegative(input.gamesPlayed),
      cleanSheets: ['GK', 'DEF', 'ALL'].includes(input.position)
        ? clampNonNegative(input.cleanSheets)
        : 0,
      updatedAt: new Date().toISOString(),
    };
    return dbPut<Player>(STORES.PLAYERS, player);
  },

  async updateStats(
    id: string,
    stats: { goals: number; assists: number; gamesPlayed: number; cleanSheets: number }
  ): Promise<Player> {
    const existing = await dbGet<Player>(STORES.PLAYERS, id);
    if (!existing) {
      throw new Error('PLAYER_NOT_FOUND');
    }
    return this.save({
      ...existing,
      goals: stats.goals,
      assists: stats.assists,
      gamesPlayed: stats.gamesPlayed,
      cleanSheets: ['GK', 'DEF', 'ALL'].includes(existing.position) ? stats.cleanSheets : 0,
    });
  },

  async remove(id: string): Promise<void> {
    await dbDelete(STORES.PLAYERS, id);
  },
};
