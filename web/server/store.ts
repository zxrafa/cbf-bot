import crypto from 'node:crypto';
import { MongoClient, type Collection, type Db } from 'mongodb';
import type {
  AdminAccount,
  AdminPermissions,
  AdminRole,
  Club,
  DatabaseBackup,
  NewsCategory,
  NewsItem,
  Player,
  PlayerPosition,
  PublicAdminAccount,
  SiteSettings,
} from '../src/types/wfcl';
import {
  asSafeNonNegativeInt,
  asSafeString,
  generateServerId,
  hashServerPassword,
  isValidHexColorServer,
  sanitizeEmailServer,
  sanitizeExternalUrlServer,
  sanitizeMediaUrl,
  sanitizePermissions,
  verifyServerPassword,
} from './security.js';

export const FULL_PERMISSIONS: AdminPermissions = {
  manageTheme: true,
  manageNews: true,
  manageClubs: true,
  managePlayers: true,
  manageStats: true,
  manageLinks: true,
  manageAdmins: true,
};

export function createDefaultSiteSettings(): SiteSettings {
  return {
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
      accentBlue: '#10B981',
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
}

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

export interface WfclStore {
  readonly mode: 'mongodb' | 'memory';
  ensureInitialized(): Promise<void>;
  needsAdminSetup(): Promise<boolean>;
  claimFirstAdmin(input: {
    username: string;
    displayName: string;
    password: string;
  }): Promise<PublicAdminAccount>;
  authenticateAdmin(username: string, password: string): Promise<PublicAdminAccount | null>;
  getAdminById(id: string): Promise<AdminAccount | null>;
  listPublicAdmins(): Promise<PublicAdminAccount[]>;
  createAdmin(input: {
    username: string;
    displayName: string;
    password: string;
    role: AdminRole;
    permissions: AdminPermissions;
  }): Promise<PublicAdminAccount>;
  updateAdmin(
    id: string,
    patch: {
      displayName?: string;
      role?: AdminRole;
      permissions?: AdminPermissions;
      active?: boolean;
      newPassword?: string;
    }
  ): Promise<PublicAdminAccount>;
  changeOwnPassword(
    id: string,
    currentPassword: string,
    newPassword: string
  ): Promise<PublicAdminAccount>;
  deleteAdmin(id: string): Promise<void>;
  getSettings(): Promise<SiteSettings>;
  updateSettings(patch: Partial<Omit<SiteSettings, 'id'>>): Promise<SiteSettings>;
  listNews(): Promise<NewsItem[]>;
  saveNews(input: {
    id?: string;
    title: string;
    summary: string;
    content: string;
    category: NewsCategory;
    featured: boolean;
    coverImageUrl: string | null;
    authorName: string;
    publishedAt?: string;
  }): Promise<NewsItem>;
  deleteNews(id: string): Promise<void>;
  listClubs(): Promise<Club[]>;
  saveClub(input: {
    id?: string;
    name: string;
    shortCode: string;
    country: string;
    countryCode: string;
    crestUrl: string | null;
    managerName: string;
    managerPhotoUrl: string | null;
    foundedInfo: string;
  }): Promise<Club>;
  deleteClubWithCascade(id: string): Promise<void>;
  listPlayers(): Promise<Player[]>;
  savePlayer(input: {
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
  }): Promise<Player>;
  updatePlayerStats(
    id: string,
    stats: { goals: number; assists: number; gamesPlayed: number; cleanSheets: number }
  ): Promise<Player>;
  deletePlayer(id: string): Promise<void>;
  exportBackup(): Promise<DatabaseBackup>;
  importBackup(backup: DatabaseBackup): Promise<void>;
}

function mergeSettings(
  current: SiteSettings,
  patch: Partial<Omit<SiteSettings, 'id'>>
): SiteSettings {
  const nextLinks = patch.links
    ? {
        discord: sanitizeExternalUrlServer(patch.links.discord),
        instagram: sanitizeExternalUrlServer(patch.links.instagram),
        twitter: sanitizeExternalUrlServer(patch.links.twitter),
        youtube: sanitizeExternalUrlServer(patch.links.youtube),
        tiktok: sanitizeExternalUrlServer(patch.links.tiktok),
        twitch: sanitizeExternalUrlServer(patch.links.twitch),
        email: sanitizeEmailServer(patch.links.email),
      }
    : current.links;

  const nextTheme = patch.theme
    ? {
        primaryPink: isValidHexColorServer(patch.theme.primaryPink)
          ? patch.theme.primaryPink
          : current.theme.primaryPink,
        secondaryPurple: isValidHexColorServer(patch.theme.secondaryPurple)
          ? patch.theme.secondaryPurple
          : current.theme.secondaryPurple,
        accentBlue: isValidHexColorServer(patch.theme.accentBlue)
          ? patch.theme.accentBlue
          : current.theme.accentBlue,
        bgBase: isValidHexColorServer(patch.theme.bgBase)
          ? patch.theme.bgBase
          : current.theme.bgBase,
        surfaceColor: isValidHexColorServer(patch.theme.surfaceColor)
          ? patch.theme.surfaceColor
          : current.theme.surfaceColor,
        displayFont: asSafeString(patch.theme.displayFont, 60) || current.theme.displayFont,
        bodyFont: asSafeString(patch.theme.bodyFont, 60) || current.theme.bodyFont,
        neonIntensity:
          typeof patch.theme.neonIntensity === 'number' &&
          Number.isFinite(patch.theme.neonIntensity)
            ? Math.max(0, Math.min(1, patch.theme.neonIntensity))
            : current.theme.neonIntensity,
      }
    : current.theme;

  return {
    id: 'default',
    leagueName:
      patch.leagueName !== undefined
        ? asSafeString(patch.leagueName, 140) || current.leagueName
        : current.leagueName,
    leagueShortName:
      patch.leagueShortName !== undefined
        ? asSafeString(patch.leagueShortName, 16) || current.leagueShortName
        : current.leagueShortName,
    logoUrl: patch.logoUrl !== undefined ? sanitizeMediaUrl(patch.logoUrl) : current.logoUrl,
    heroBannerUrl:
      patch.heroBannerUrl !== undefined
        ? sanitizeMediaUrl(patch.heroBannerUrl)
        : current.heroBannerUrl,
    heroTitle:
      patch.heroTitle !== undefined
        ? asSafeString(patch.heroTitle, 180) || current.heroTitle
        : current.heroTitle,
    heroSubtitle:
      patch.heroSubtitle !== undefined
        ? asSafeString(patch.heroSubtitle, 400)
        : current.heroSubtitle,
    heroBadge:
      patch.heroBadge !== undefined ? asSafeString(patch.heroBadge, 80) : current.heroBadge,
    theme: nextTheme,
    links: nextLinks,
    institutionalText:
      patch.institutionalText !== undefined
        ? asSafeString(patch.institutionalText, 500)
        : current.institutionalText,
    updatedAt: new Date().toISOString(),
  };
}

function stripMongoId<T extends object>(doc: T & { _id?: unknown }): T {
  const copy = { ...doc };
  delete copy._id;
  return copy;
}

/* ==================== MONGODB STORE (PRODUCTION & VERCEL) ==================== */

interface GlobalMongoCache {
  clientPromise?: Promise<MongoClient>;
  indexesEnsured?: boolean;
}

const globalCache = globalThis as unknown as { __wfclMongoCache?: GlobalMongoCache };

function getMongoDb(uri: string, dbName: string): Promise<Db> {
  if (!globalCache.__wfclMongoCache) {
    globalCache.__wfclMongoCache = {};
  }
  if (!globalCache.__wfclMongoCache.clientPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8000,
    });
    globalCache.__wfclMongoCache.clientPromise = client.connect();
  }
  return globalCache.__wfclMongoCache.clientPromise.then((client) => client.db(dbName));
}

class MongoWfclStore implements WfclStore {
  readonly mode = 'mongodb' as const;
  private readonly uri: string;
  private readonly dbName: string;

  constructor(uri: string, dbName: string) {
    this.uri = uri;
    this.dbName = dbName;
  }

  private async db(): Promise<Db> {
    return getMongoDb(this.uri, this.dbName);
  }

  private async colSettings(): Promise<Collection<SiteSettings>> {
    return (await this.db()).collection<SiteSettings>('site_settings');
  }

  private async colAdmins(): Promise<Collection<AdminAccount>> {
    return (await this.db()).collection<AdminAccount>('admins');
  }

  private async colNews(): Promise<Collection<NewsItem>> {
    return (await this.db()).collection<NewsItem>('news');
  }

  private async colClubs(): Promise<Collection<Club>> {
    return (await this.db()).collection<Club>('clubs');
  }

  private async colPlayers(): Promise<Collection<Player>> {
    return (await this.db()).collection<Player>('players');
  }

  async ensureInitialized(): Promise<void> {
    const db = await this.db();
    if (!globalCache.__wfclMongoCache?.indexesEnsured) {
      await Promise.all([
        db.collection('site_settings').createIndex({ id: 1 }, { unique: true }),
        db.collection('admins').createIndex({ id: 1 }, { unique: true }),
        db.collection('admins').createIndex({ username: 1 }, { unique: true }),
        db.collection('clubs').createIndex({ id: 1 }, { unique: true }),
        db.collection('clubs').createIndex({ name: 1 }),
        db.collection('players').createIndex({ id: 1 }, { unique: true }),
        db.collection('players').createIndex({ clubId: 1 }),
        db.collection('players').createIndex({ goals: -1 }),
        db.collection('players').createIndex({ assists: -1 }),
        db.collection('players').createIndex({ cleanSheets: -1 }),
        db.collection('news').createIndex({ id: 1 }, { unique: true }),
        db.collection('news').createIndex({ publishedAt: -1 }),
      ]);
      if (globalCache.__wfclMongoCache) {
        globalCache.__wfclMongoCache.indexesEnsured = true;
      }
    }

    const settingsCol = await this.colSettings();
    const existingSettings = await settingsCol.findOne({ id: 'default' });
    if (!existingSettings) {
      await settingsCol.insertOne(createDefaultSiteSettings());
    }

    // If WFCL_ADMIN_PASSWORD is configured via server env, ensure master 'admin' exists
    const envPassword = process.env.WFCL_ADMIN_PASSWORD?.trim();
    if (envPassword && envPassword.length >= 6) {
      const adminsCol = await this.colAdmins();
      const existingMaster = await adminsCol.findOne({ username: 'admin' });
      if (!existingMaster) {
        const { salt, hash } = hashServerPassword(envPassword);
        await adminsCol.insertOne({
          id: generateServerId(),
          username: 'admin',
          displayName: 'Diretoria CBF',
          passwordHash: hash,
          salt,
          role: 'super_admin',
          permissions: { ...FULL_PERMISSIONS },
          active: true,
          mustChangePassword: false,
          createdAt: new Date().toISOString(),
        });
      }
    }
  }

  async needsAdminSetup(): Promise<boolean> {
    const envPassword = process.env.WFCL_ADMIN_PASSWORD?.trim();
    if (envPassword && envPassword.length >= 6) {
      return false;
    }
    const count = await (await this.colAdmins()).countDocuments({});
    return count === 0;
  }

  async claimFirstAdmin(input: {
    username: string;
    displayName: string;
    password: string;
  }): Promise<PublicAdminAccount> {
    const envPassword = process.env.WFCL_ADMIN_PASSWORD?.trim();
    if (envPassword && envPassword.length >= 6) {
      throw new Error('SETUP_LOCKED');
    }

    const adminsCol = await this.colAdmins();
    const count = await adminsCol.countDocuments({});
    if (count > 0) {
      throw new Error('SETUP_LOCKED');
    }

    const username = asSafeString(input.username, 40).toLowerCase();
    if (username.length < 3 || !/^[a-z0-9._-]+$/.test(username)) {
      throw new Error('USERNAME_TOO_SHORT');
    }
    if (typeof input.password !== 'string' || input.password.length < 6) {
      throw new Error('PASSWORD_TOO_SHORT');
    }

    const { salt, hash } = hashServerPassword(input.password);
    const created: AdminAccount = {
      id: generateServerId(),
      username,
      displayName: asSafeString(input.displayName, 80) || 'Diretoria CBF',
      passwordHash: hash,
      salt,
      role: 'super_admin',
      permissions: { ...FULL_PERMISSIONS },
      active: true,
      mustChangePassword: false,
      createdAt: new Date().toISOString(),
    };

    await adminsCol.insertOne(created);
    return toPublicAdmin(created);
  }

  async authenticateAdmin(username: string, password: string): Promise<PublicAdminAccount | null> {
    const normalized = asSafeString(username, 64).toLowerCase();
    if (!normalized || typeof password !== 'string') return null;

    const adminsCol = await this.colAdmins();
    const candidate = await adminsCol.findOne({ username: normalized });
    if (!candidate || !candidate.active) {
      return null;
    }

    // Configured WFCL_ADMIN_PASSWORD overrides fallback hash for master 'admin'
    const envPassword = process.env.WFCL_ADMIN_PASSWORD?.trim();
    if (normalized === 'admin' && envPassword && envPassword.length >= 6) {
      const a = Buffer.from(password, 'utf8');
      const b = Buffer.from(envPassword, 'utf8');
      if (a.length === b.length && requireTimingSafeEqual(a, b)) {
        return toPublicAdmin(stripMongoId(candidate));
      }
      return null;
    }

    const ok = verifyServerPassword(password, candidate.salt, candidate.passwordHash);
    return ok ? toPublicAdmin(stripMongoId(candidate)) : null;
  }

  async getAdminById(id: string): Promise<AdminAccount | null> {
    const found = await (await this.colAdmins()).findOne({ id });
    return found ? stripMongoId(found) : null;
  }

  async listPublicAdmins(): Promise<PublicAdminAccount[]> {
    const docs = await (await this.colAdmins()).find({}).sort({ createdAt: 1 }).toArray();
    return docs.map((d) => toPublicAdmin(stripMongoId(d)));
  }

  async createAdmin(input: {
    username: string;
    displayName: string;
    password: string;
    role: AdminRole;
    permissions: AdminPermissions;
  }): Promise<PublicAdminAccount> {
    const username = asSafeString(input.username, 40).toLowerCase();
    if (username.length < 3 || !/^[a-z0-9._-]+$/.test(username)) {
      throw new Error('USERNAME_TOO_SHORT');
    }
    if (typeof input.password !== 'string' || input.password.length < 6) {
      throw new Error('PASSWORD_TOO_SHORT');
    }

    const adminsCol = await this.colAdmins();
    const exists = await adminsCol.findOne({ username });
    if (exists) {
      throw new Error('USERNAME_EXISTS');
    }

    const { salt, hash } = hashServerPassword(input.password);
    const role: AdminRole = input.role === 'super_admin' ? 'super_admin' : 'admin';
    const created: AdminAccount = {
      id: generateServerId(),
      username,
      displayName: asSafeString(input.displayName, 80) || username,
      passwordHash: hash,
      salt,
      role,
      permissions:
        role === 'super_admin'
          ? { ...FULL_PERMISSIONS }
          : sanitizePermissions(input.permissions, {
              manageTheme: false,
              manageNews: true,
              manageClubs: true,
              managePlayers: true,
              manageStats: true,
              manageLinks: false,
              manageAdmins: false,
            }),
      active: true,
      mustChangePassword: false,
      createdAt: new Date().toISOString(),
    };

    await adminsCol.insertOne(created);
    return toPublicAdmin(created);
  }

  async updateAdmin(
    id: string,
    patch: {
      displayName?: string;
      role?: AdminRole;
      permissions?: AdminPermissions;
      active?: boolean;
      newPassword?: string;
    }
  ): Promise<PublicAdminAccount> {
    const adminsCol = await this.colAdmins();
    const all = (await adminsCol.find({}).toArray()).map(stripMongoId);
    const current = all.find((a) => a.id === id);
    if (!current) {
      throw new Error('ADMIN_NOT_FOUND');
    }

    const nextRole: AdminRole =
      patch.role === 'super_admin' || patch.role === 'admin' ? patch.role : current.role;
    const nextActive = typeof patch.active === 'boolean' ? patch.active : current.active;
    const nextPermissions =
      nextRole === 'super_admin'
        ? { ...FULL_PERMISSIONS }
        : sanitizePermissions(patch.permissions, current.permissions);

    const isCurrentlyMaster =
      current.active && current.role === 'super_admin' && current.permissions.manageAdmins;
    const willRemainMaster =
      nextActive && nextRole === 'super_admin' && nextPermissions.manageAdmins;

    if (isCurrentlyMaster && !willRemainMaster) {
      const otherMasters = all.filter(
        (a) =>
          a.id !== id && a.active && a.role === 'super_admin' && a.permissions.manageAdmins
      );
      if (otherMasters.length === 0) {
        throw new Error('LAST_SUPER_ADMIN_PROTECTED');
      }
    }

    let passwordHash = current.passwordHash;
    let salt = current.salt;
    let mustChangePassword = current.mustChangePassword;

    if (typeof patch.newPassword === 'string' && patch.newPassword.length > 0) {
      if (patch.newPassword.length < 6) {
        throw new Error('PASSWORD_TOO_SHORT');
      }
      const nextCred = hashServerPassword(patch.newPassword);
      salt = nextCred.salt;
      passwordHash = nextCred.hash;
      mustChangePassword = false;
    }

    const updated: AdminAccount = {
      ...current,
      displayName: asSafeString(patch.displayName, 80) || current.displayName,
      role: nextRole,
      permissions: nextPermissions,
      active: nextActive,
      passwordHash,
      salt,
      mustChangePassword,
    };

    await adminsCol.replaceOne({ id }, updated);
    return toPublicAdmin(updated);
  }

  async changeOwnPassword(
    id: string,
    currentPassword: string,
    newPassword: string
  ): Promise<PublicAdminAccount> {
    const adminsCol = await this.colAdmins();
    const existing = await adminsCol.findOne({ id });
    if (!existing) {
      throw new Error('ADMIN_NOT_FOUND');
    }
    const clean = stripMongoId(existing);
    if (!verifyServerPassword(currentPassword, clean.salt, clean.passwordHash)) {
      throw new Error('INVALID_CURRENT_PASSWORD');
    }
    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      throw new Error('PASSWORD_TOO_SHORT');
    }
    const nextCred = hashServerPassword(newPassword);
    const updated: AdminAccount = {
      ...clean,
      salt: nextCred.salt,
      passwordHash: nextCred.hash,
      mustChangePassword: false,
    };
    await adminsCol.replaceOne({ id }, updated);
    return toPublicAdmin(updated);
  }

  async deleteAdmin(id: string): Promise<void> {
    const adminsCol = await this.colAdmins();
    const all = (await adminsCol.find({}).toArray()).map(stripMongoId);
    const target = all.find((a) => a.id === id);
    if (!target) return;

    if (target.active && target.role === 'super_admin' && target.permissions.manageAdmins) {
      const otherMasters = all.filter(
        (a) =>
          a.id !== id && a.active && a.role === 'super_admin' && a.permissions.manageAdmins
      );
      if (otherMasters.length === 0) {
        throw new Error('LAST_SUPER_ADMIN_PROTECTED');
      }
    }
    await adminsCol.deleteOne({ id });
  }

  async getSettings(): Promise<SiteSettings> {
    const found = await (await this.colSettings()).findOne({ id: 'default' });
    return found ? stripMongoId(found) : createDefaultSiteSettings();
  }

  async updateSettings(patch: Partial<Omit<SiteSettings, 'id'>>): Promise<SiteSettings> {
    const current = await this.getSettings();
    const updated = mergeSettings(current, patch);
    await (await this.colSettings()).replaceOne({ id: 'default' }, updated, { upsert: true });
    return updated;
  }

  async listNews(): Promise<NewsItem[]> {
    const docs = await (await this.colNews()).find({}).sort({ publishedAt: -1 }).toArray();
    return docs.map(stripMongoId);
  }

  async saveNews(input: {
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
    const col = await this.colNews();
    const existing = input.id ? await col.findOne({ id: input.id }) : null;
    const now = new Date().toISOString();
    const item: NewsItem = {
      id: existing ? existing.id : generateServerId(),
      title: asSafeString(input.title, 220),
      summary: asSafeString(input.summary, 400),
      content: asSafeString(input.content, 20000),
      category: input.category === 'official' ? 'official' : 'news',
      featured: Boolean(input.featured),
      coverImageUrl: sanitizeMediaUrl(input.coverImageUrl),
      authorName: asSafeString(input.authorName, 80) || 'CBF',
      publishedAt: input.publishedAt || existing?.publishedAt || now,
      updatedAt: now,
    };
    await col.replaceOne({ id: item.id }, item, { upsert: true });
    return item;
  }

  async deleteNews(id: string): Promise<void> {
    await (await this.colNews()).deleteOne({ id });
  }

  async listClubs(): Promise<Club[]> {
    const docs = await (await this.colClubs()).find({}).sort({ name: 1 }).toArray();
    return docs.map(stripMongoId);
  }

  async saveClub(input: {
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
    const col = await this.colClubs();
    const existing = input.id ? await col.findOne({ id: input.id }) : null;
    const club: Club = {
      id: existing ? existing.id : generateServerId(),
      name: asSafeString(input.name, 120),
      shortCode: asSafeString(input.shortCode, 4).toUpperCase(),
      country: asSafeString(input.country, 80),
      countryCode: asSafeString(input.countryCode, 2).toUpperCase(),
      crestUrl: sanitizeMediaUrl(input.crestUrl),
      managerName: asSafeString(input.managerName, 100),
      managerPhotoUrl: sanitizeMediaUrl(input.managerPhotoUrl),
      foundedInfo: asSafeString(input.foundedInfo, 60),
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    await col.replaceOne({ id: club.id }, club, { upsert: true });
    return club;
  }

  async deleteClubWithCascade(id: string): Promise<void> {
    await (await this.colPlayers()).deleteMany({ clubId: id });
    await (await this.colClubs()).deleteOne({ id });
  }

  async listPlayers(): Promise<Player[]> {
    const docs = await (await this.colPlayers()).find({}).sort({ name: 1 }).toArray();
    return docs.map(stripMongoId);
  }

  async savePlayer(input: {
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
    const col = await this.colPlayers();
    const existing = input.id ? await col.findOne({ id: input.id }) : null;
    const validPos: PlayerPosition =
      input.position === 'GK' ||
      input.position === 'DEF' ||
      input.position === 'MID' ||
      input.position === 'FWD' ||
      input.position === 'ALL'
        ? input.position
        : 'FWD';

    const player: Player = {
      id: existing ? existing.id : generateServerId(),
      clubId: asSafeString(input.clubId, 100),
      name: asSafeString(input.name, 120),
      nickname: asSafeString(input.nickname, 60),
      position: validPos,
      shirtNumber:
        input.shirtNumber !== null && Number.isFinite(input.shirtNumber)
          ? Math.max(1, Math.min(99, Math.floor(input.shirtNumber)))
          : null,
      nationality: asSafeString(input.nationality, 80),
      photoUrl: sanitizeMediaUrl(input.photoUrl),
      goals: asSafeNonNegativeInt(input.goals),
      assists: asSafeNonNegativeInt(input.assists),
      gamesPlayed: asSafeNonNegativeInt(input.gamesPlayed),
      cleanSheets: validPos === 'GK' ? asSafeNonNegativeInt(input.cleanSheets) : 0,
      updatedAt: new Date().toISOString(),
    };
    await col.replaceOne({ id: player.id }, player, { upsert: true });
    return player;
  }

  async updatePlayerStats(
    id: string,
    stats: { goals: number; assists: number; gamesPlayed: number; cleanSheets: number }
  ): Promise<Player> {
    const col = await this.colPlayers();
    const existing = await col.findOne({ id });
    if (!existing) {
      throw new Error('PLAYER_NOT_FOUND');
    }
    const clean = stripMongoId(existing);
    return this.savePlayer({
      ...clean,
      goals: stats.goals,
      assists: stats.assists,
      gamesPlayed: stats.gamesPlayed,
      cleanSheets: clean.position === 'GK' ? stats.cleanSheets : 0,
    });
  }

  async deletePlayer(id: string): Promise<void> {
    await (await this.colPlayers()).deleteOne({ id });
  }

  async exportBackup(): Promise<DatabaseBackup> {
    const [site_settings, admins, news, clubs, players] = await Promise.all([
      this.getSettings(),
      (await this.colAdmins()).find({}).toArray(),
      this.listNews(),
      this.listClubs(),
      this.listPlayers(),
    ]);
    return {
      version: 2,
      exportedAt: new Date().toISOString(),
      site_settings,
      admins: admins.map(stripMongoId),
      news,
      clubs,
      players,
    };
  }

  async importBackup(backup: DatabaseBackup): Promise<void> {
    const settingsCol = await this.colSettings();
    const newsCol = await this.colNews();
    const clubsCol = await this.colClubs();
    const playersCol = await this.colPlayers();

    await settingsCol.replaceOne(
      { id: 'default' },
      mergeSettings(createDefaultSiteSettings(), backup.site_settings),
      { upsert: true }
    );

    await Promise.all([newsCol.deleteMany({}), clubsCol.deleteMany({}), playersCol.deleteMany({})]);

    if (backup.clubs.length > 0) {
      for (const c of backup.clubs) {
        await this.saveClub(c);
      }
    }
    if (backup.players.length > 0) {
      for (const p of backup.players) {
        await this.savePlayer(p);
      }
    }
    if (backup.news.length > 0) {
      for (const n of backup.news) {
        await this.saveNews(n);
      }
    }
  }
}

/* ==================== MEMORY FALLBACK STORE (WHEN MONGODB_URI UNSET) ==================== */

class MemoryWfclStore implements WfclStore {
  readonly mode = 'memory' as const;
  private settings: SiteSettings = createDefaultSiteSettings();
  private admins = new Map<string, AdminAccount>();
  private news = new Map<string, NewsItem>();
  private clubs = new Map<string, Club>();
  private players = new Map<string, Player>();

  async ensureInitialized(): Promise<void> {
    const envPassword = process.env.WFCL_ADMIN_PASSWORD?.trim();
    if (envPassword && envPassword.length >= 6) {
      const hasMaster = Array.from(this.admins.values()).some((a) => a.username === 'admin');
      if (!hasMaster) {
        const { salt, hash } = hashServerPassword(envPassword);
        const master: AdminAccount = {
          id: generateServerId(),
          username: 'admin',
          displayName: 'Diretoria CBF',
          passwordHash: hash,
          salt,
          role: 'super_admin',
          permissions: { ...FULL_PERMISSIONS },
          active: true,
          mustChangePassword: false,
          createdAt: new Date().toISOString(),
        };
        this.admins.set(master.id, master);
      }
    }
  }

  async needsAdminSetup(): Promise<boolean> {
    const envPassword = process.env.WFCL_ADMIN_PASSWORD?.trim();
    if (envPassword && envPassword.length >= 6) return false;
    return this.admins.size === 0;
  }

  async claimFirstAdmin(input: {
    username: string;
    displayName: string;
    password: string;
  }): Promise<PublicAdminAccount> {
    if (!(await this.needsAdminSetup())) {
      throw new Error('SETUP_LOCKED');
    }
    const username = asSafeString(input.username, 40).toLowerCase();
    if (username.length < 3 || !/^[a-z0-9._-]+$/.test(username)) {
      throw new Error('USERNAME_TOO_SHORT');
    }
    if (typeof input.password !== 'string' || input.password.length < 6) {
      throw new Error('PASSWORD_TOO_SHORT');
    }
    const { salt, hash } = hashServerPassword(input.password);
    const created: AdminAccount = {
      id: generateServerId(),
      username,
      displayName: asSafeString(input.displayName, 80) || 'Diretoria CBF',
      passwordHash: hash,
      salt,
      role: 'super_admin',
      permissions: { ...FULL_PERMISSIONS },
      active: true,
      mustChangePassword: false,
      createdAt: new Date().toISOString(),
    };
    this.admins.set(created.id, created);
    return toPublicAdmin(created);
  }

  async authenticateAdmin(username: string, password: string): Promise<PublicAdminAccount | null> {
    const normalized = asSafeString(username, 64).toLowerCase();
    const candidate = Array.from(this.admins.values()).find((a) => a.username === normalized);
    if (!candidate || !candidate.active) return null;

    const envPassword = process.env.WFCL_ADMIN_PASSWORD?.trim();
    if (normalized === 'admin' && envPassword && envPassword.length >= 6) {
      const a = Buffer.from(password, 'utf8');
      const b = Buffer.from(envPassword, 'utf8');
      if (a.length === b.length && requireTimingSafeEqual(a, b)) {
        return toPublicAdmin(candidate);
      }
      return null;
    }
    return verifyServerPassword(password, candidate.salt, candidate.passwordHash)
      ? toPublicAdmin(candidate)
      : null;
  }

  async getAdminById(id: string): Promise<AdminAccount | null> {
    return this.admins.get(id) ?? null;
  }

  async listPublicAdmins(): Promise<PublicAdminAccount[]> {
    return Array.from(this.admins.values())
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map(toPublicAdmin);
  }

  async createAdmin(input: {
    username: string;
    displayName: string;
    password: string;
    role: AdminRole;
    permissions: AdminPermissions;
  }): Promise<PublicAdminAccount> {
    const username = asSafeString(input.username, 40).toLowerCase();
    if (username.length < 3 || !/^[a-z0-9._-]+$/.test(username)) {
      throw new Error('USERNAME_TOO_SHORT');
    }
    if (typeof input.password !== 'string' || input.password.length < 6) {
      throw new Error('PASSWORD_TOO_SHORT');
    }
    if (Array.from(this.admins.values()).some((a) => a.username === username)) {
      throw new Error('USERNAME_EXISTS');
    }
    const { salt, hash } = hashServerPassword(input.password);
    const role: AdminRole = input.role === 'super_admin' ? 'super_admin' : 'admin';
    const created: AdminAccount = {
      id: generateServerId(),
      username,
      displayName: asSafeString(input.displayName, 80) || username,
      passwordHash: hash,
      salt,
      role,
      permissions:
        role === 'super_admin'
          ? { ...FULL_PERMISSIONS }
          : sanitizePermissions(input.permissions, {
              manageTheme: false,
              manageNews: true,
              manageClubs: true,
              managePlayers: true,
              manageStats: true,
              manageLinks: false,
              manageAdmins: false,
            }),
      active: true,
      mustChangePassword: false,
      createdAt: new Date().toISOString(),
    };
    this.admins.set(created.id, created);
    return toPublicAdmin(created);
  }

  async updateAdmin(
    id: string,
    patch: {
      displayName?: string;
      role?: AdminRole;
      permissions?: AdminPermissions;
      active?: boolean;
      newPassword?: string;
    }
  ): Promise<PublicAdminAccount> {
    const current = this.admins.get(id);
    if (!current) throw new Error('ADMIN_NOT_FOUND');

    const nextRole: AdminRole =
      patch.role === 'super_admin' || patch.role === 'admin' ? patch.role : current.role;
    const nextActive = typeof patch.active === 'boolean' ? patch.active : current.active;
    const nextPermissions =
      nextRole === 'super_admin'
        ? { ...FULL_PERMISSIONS }
        : sanitizePermissions(patch.permissions, current.permissions);

    const isCurrentlyMaster =
      current.active && current.role === 'super_admin' && current.permissions.manageAdmins;
    const willRemainMaster =
      nextActive && nextRole === 'super_admin' && nextPermissions.manageAdmins;

    if (isCurrentlyMaster && !willRemainMaster) {
      const otherMasters = Array.from(this.admins.values()).filter(
        (a) =>
          a.id !== id && a.active && a.role === 'super_admin' && a.permissions.manageAdmins
      );
      if (otherMasters.length === 0) throw new Error('LAST_SUPER_ADMIN_PROTECTED');
    }

    let passwordHash = current.passwordHash;
    let salt = current.salt;
    let mustChangePassword = current.mustChangePassword;
    if (typeof patch.newPassword === 'string' && patch.newPassword.length > 0) {
      if (patch.newPassword.length < 6) throw new Error('PASSWORD_TOO_SHORT');
      const nextCred = hashServerPassword(patch.newPassword);
      salt = nextCred.salt;
      passwordHash = nextCred.hash;
      mustChangePassword = false;
    }

    const updated: AdminAccount = {
      ...current,
      displayName: asSafeString(patch.displayName, 80) || current.displayName,
      role: nextRole,
      permissions: nextPermissions,
      active: nextActive,
      passwordHash,
      salt,
      mustChangePassword,
    };
    this.admins.set(id, updated);
    return toPublicAdmin(updated);
  }

  async changeOwnPassword(
    id: string,
    currentPassword: string,
    newPassword: string
  ): Promise<PublicAdminAccount> {
    const existing = this.admins.get(id);
    if (!existing) throw new Error('ADMIN_NOT_FOUND');
    if (!verifyServerPassword(currentPassword, existing.salt, existing.passwordHash)) {
      throw new Error('INVALID_CURRENT_PASSWORD');
    }
    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      throw new Error('PASSWORD_TOO_SHORT');
    }
    const nextCred = hashServerPassword(newPassword);
    const updated: AdminAccount = {
      ...existing,
      salt: nextCred.salt,
      passwordHash: nextCred.hash,
      mustChangePassword: false,
    };
    this.admins.set(id, updated);
    return toPublicAdmin(updated);
  }

  async deleteAdmin(id: string): Promise<void> {
    const target = this.admins.get(id);
    if (!target) return;
    if (target.active && target.role === 'super_admin' && target.permissions.manageAdmins) {
      const otherMasters = Array.from(this.admins.values()).filter(
        (a) =>
          a.id !== id && a.active && a.role === 'super_admin' && a.permissions.manageAdmins
      );
      if (otherMasters.length === 0) throw new Error('LAST_SUPER_ADMIN_PROTECTED');
    }
    this.admins.delete(id);
  }

  async getSettings(): Promise<SiteSettings> {
    return this.settings;
  }

  async updateSettings(patch: Partial<Omit<SiteSettings, 'id'>>): Promise<SiteSettings> {
    this.settings = mergeSettings(this.settings, patch);
    return this.settings;
  }

  async listNews(): Promise<NewsItem[]> {
    return Array.from(this.news.values()).sort((a, b) =>
      b.publishedAt.localeCompare(a.publishedAt)
    );
  }

  async saveNews(input: {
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
    const existing = input.id ? this.news.get(input.id) : undefined;
    const now = new Date().toISOString();
    const item: NewsItem = {
      id: existing?.id ?? generateServerId(),
      title: asSafeString(input.title, 220),
      summary: asSafeString(input.summary, 400),
      content: asSafeString(input.content, 20000),
      category: input.category === 'official' ? 'official' : 'news',
      featured: Boolean(input.featured),
      coverImageUrl: sanitizeMediaUrl(input.coverImageUrl),
      authorName: asSafeString(input.authorName, 80) || 'CBF',
      publishedAt: input.publishedAt || existing?.publishedAt || now,
      updatedAt: now,
    };
    this.news.set(item.id, item);
    return item;
  }

  async deleteNews(id: string): Promise<void> {
    this.news.delete(id);
  }

  async listClubs(): Promise<Club[]> {
    return Array.from(this.clubs.values()).sort((a, b) => a.name.localeCompare(b.name));
  }

  async saveClub(input: {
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
    const existing = input.id ? this.clubs.get(input.id) : undefined;
    const club: Club = {
      id: existing?.id ?? generateServerId(),
      name: asSafeString(input.name, 120),
      shortCode: asSafeString(input.shortCode, 4).toUpperCase(),
      country: asSafeString(input.country, 80),
      countryCode: asSafeString(input.countryCode, 2).toUpperCase(),
      crestUrl: sanitizeMediaUrl(input.crestUrl),
      managerName: asSafeString(input.managerName, 100),
      managerPhotoUrl: sanitizeMediaUrl(input.managerPhotoUrl),
      foundedInfo: asSafeString(input.foundedInfo, 60),
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    this.clubs.set(club.id, club);
    return club;
  }

  async deleteClubWithCascade(id: string): Promise<void> {
    for (const player of this.players.values()) {
      if (player.clubId === id) {
        this.players.delete(player.id);
      }
    }
    this.clubs.delete(id);
  }

  async listPlayers(): Promise<Player[]> {
    return Array.from(this.players.values()).sort((a, b) => a.name.localeCompare(b.name));
  }

  async savePlayer(input: {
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
    const existing = input.id ? this.players.get(input.id) : undefined;
    const validPos: PlayerPosition =
      input.position === 'GK' ||
      input.position === 'DEF' ||
      input.position === 'MID' ||
      input.position === 'FWD' ||
      input.position === 'ALL'
        ? input.position
        : 'FWD';
    const player: Player = {
      id: existing?.id ?? generateServerId(),
      clubId: asSafeString(input.clubId, 100),
      name: asSafeString(input.name, 120),
      nickname: asSafeString(input.nickname, 60),
      position: validPos,
      shirtNumber:
        input.shirtNumber !== null && Number.isFinite(input.shirtNumber)
          ? Math.max(1, Math.min(99, Math.floor(input.shirtNumber)))
          : null,
      nationality: asSafeString(input.nationality, 80),
      photoUrl: sanitizeMediaUrl(input.photoUrl),
      goals: asSafeNonNegativeInt(input.goals),
      assists: asSafeNonNegativeInt(input.assists),
      gamesPlayed: asSafeNonNegativeInt(input.gamesPlayed),
      cleanSheets: validPos === 'GK' ? asSafeNonNegativeInt(input.cleanSheets) : 0,
      updatedAt: new Date().toISOString(),
    };
    this.players.set(player.id, player);
    return player;
  }

  async updatePlayerStats(
    id: string,
    stats: { goals: number; assists: number; gamesPlayed: number; cleanSheets: number }
  ): Promise<Player> {
    const existing = this.players.get(id);
    if (!existing) throw new Error('PLAYER_NOT_FOUND');
    return this.savePlayer({
      ...existing,
      goals: stats.goals,
      assists: stats.assists,
      gamesPlayed: stats.gamesPlayed,
      cleanSheets: existing.position === 'GK' ? stats.cleanSheets : 0,
    });
  }

  async deletePlayer(id: string): Promise<void> {
    this.players.delete(id);
  }

  async exportBackup(): Promise<DatabaseBackup> {
    return {
      version: 2,
      exportedAt: new Date().toISOString(),
      site_settings: this.settings,
      admins: Array.from(this.admins.values()),
      news: await this.listNews(),
      clubs: await this.listClubs(),
      players: await this.listPlayers(),
    };
  }

  async importBackup(backup: DatabaseBackup): Promise<void> {
    this.settings = mergeSettings(createDefaultSiteSettings(), backup.site_settings);
    this.clubs.clear();
    this.players.clear();
    this.news.clear();
    for (const c of backup.clubs) await this.saveClub(c);
    for (const p of backup.players) await this.savePlayer(p);
    for (const n of backup.news) await this.saveNews(n);
  }
}

function requireTimingSafeEqual(a: Buffer, b: Buffer): boolean {
  return crypto.timingSafeEqual(a, b);
}

let cachedStore: WfclStore | null = null;

export function getWfclStore(): WfclStore {
  if (cachedStore) return cachedStore;
  const mongoUri = process.env.MONGODB_URI?.trim();
  const dbName = process.env.MONGODB_DB?.trim() || 'WFCL';
  if (mongoUri) {
    cachedStore = new MongoWfclStore(mongoUri, dbName);
  } else {
    cachedStore = new MemoryWfclStore();
  }
  return cachedStore;
}
