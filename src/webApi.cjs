"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// ../../.gemini/antigravity/brain/81f8db75-5444-41c1-82b1-c03707b5d003/scratch/cbf-bot-repo/web/server/app.ts
var app_exports = {};
__export(app_exports, {
  createApiApp: () => createApiApp
});
module.exports = __toCommonJS(app_exports);
var import_express = __toESM(require("express"), 1);

// ../../.gemini/antigravity/brain/81f8db75-5444-41c1-82b1-c03707b5d003/scratch/cbf-bot-repo/web/server/security.ts
var import_node_crypto = __toESM(require("node:crypto"), 1);
var FALLBACK_SESSION_SECRET = import_node_crypto.default.randomBytes(32).toString("hex");
var TOKEN_TTL_SECONDS = 60 * 60 * 12;
function getSessionSecret() {
  const configured = process.env.WFCL_SESSION_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : FALLBACK_SESSION_SECRET;
}
function generateServerId() {
  return import_node_crypto.default.randomUUID();
}
function hashServerPassword(password, existingSalt) {
  const salt = existingSalt ?? import_node_crypto.default.randomBytes(16).toString("hex");
  const derived = import_node_crypto.default.scryptSync(password, salt, 64).toString("hex");
  return { salt, hash: `scrypt$${derived}` };
}
function verifyServerPassword(password, salt, expectedHash) {
  if (typeof password !== "string" || typeof salt !== "string" || typeof expectedHash !== "string") {
    return false;
  }
  if (!expectedHash.startsWith("scrypt$")) {
    return false;
  }
  const actualHex = expectedHash.slice("scrypt$".length);
  const derived = import_node_crypto.default.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(actualHex, "hex");
  if (derived.length !== expectedBuf.length) {
    return false;
  }
  return import_node_crypto.default.timingSafeEqual(derived, expectedBuf);
}
function signSessionToken(payload) {
  const now = Math.floor(Date.now() / 1e3);
  const fullPayload = {
    sub: payload.sub,
    username: payload.username,
    role: payload.role,
    iat: now,
    exp: now + TOKEN_TTL_SECONDS
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), "utf8").toString("base64url");
  const signature = import_node_crypto.default.createHmac("sha256", getSessionSecret()).update(encoded).digest("base64url");
  return `${encoded}.${signature}`;
}
function verifySessionToken(token) {
  if (typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;
  const expectedSig = import_node_crypto.default.createHmac("sha256", getSessionSecret()).update(encoded).digest("base64url");
  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !import_node_crypto.default.timingSafeEqual(a, b)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!isPlainRecord(parsed)) return null;
    if (typeof parsed.sub !== "string" || typeof parsed.username !== "string" || parsed.role !== "super_admin" && parsed.role !== "admin" || typeof parsed.exp !== "number") {
      return null;
    }
    const now = Math.floor(Date.now() / 1e3);
    if (parsed.exp <= now) {
      return null;
    }
    return {
      sub: parsed.sub,
      username: parsed.username,
      role: parsed.role,
      iat: typeof parsed.iat === "number" ? parsed.iat : now,
      exp: parsed.exp
    };
  } catch {
    return null;
  }
}
function isPlainRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function asSafeString(value, maxLength = 500) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}
function asSafeId(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 100) return null;
  if (trimmed.includes("$") || trimmed.includes(".") || trimmed.includes("\0")) {
    return null;
  }
  return trimmed;
}
function asSafeNonNegativeInt(value, max = 1e5) {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(max, Math.floor(num)));
}
function isValidHexColorServer(value) {
  return typeof value === "string" && /^#[0-9A-Fa-f]{6}$/.test(value.trim());
}
function sanitizeExternalUrlServer(raw) {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
}
function sanitizeEmailServer(raw) {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) ? trimmed : "";
}
function sanitizeMediaUrl(raw) {
  if (raw === null || raw === void 0 || raw === "") return null;
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/assets/") && !trimmed.includes("..")) {
    return trimmed;
  }
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    if (trimmed.length > 4e6) {
      return null;
    }
    return trimmed;
  }
  const external = sanitizeExternalUrlServer(trimmed);
  return external || null;
}
function sanitizePermissions(raw, fallback) {
  if (!isPlainRecord(raw)) return { ...fallback };
  return {
    manageTheme: typeof raw.manageTheme === "boolean" ? raw.manageTheme : fallback.manageTheme,
    manageNews: typeof raw.manageNews === "boolean" ? raw.manageNews : fallback.manageNews,
    manageClubs: typeof raw.manageClubs === "boolean" ? raw.manageClubs : fallback.manageClubs,
    managePlayers: typeof raw.managePlayers === "boolean" ? raw.managePlayers : fallback.managePlayers,
    manageStats: typeof raw.manageStats === "boolean" ? raw.manageStats : fallback.manageStats,
    manageLinks: typeof raw.manageLinks === "boolean" ? raw.manageLinks : fallback.manageLinks,
    manageAdmins: typeof raw.manageAdmins === "boolean" ? raw.manageAdmins : fallback.manageAdmins
  };
}

// ../../.gemini/antigravity/brain/81f8db75-5444-41c1-82b1-c03707b5d003/scratch/cbf-bot-repo/web/server/store.ts
var import_node_crypto2 = __toESM(require("node:crypto"), 1);
var import_mongodb = require("mongodb");
var FULL_PERMISSIONS = {
  manageTheme: true,
  manageNews: true,
  manageClubs: true,
  managePlayers: true,
  manageStats: true,
  manageLinks: true,
  manageAdmins: true
};
function createDefaultSiteSettings() {
  return {
    id: "default",
    leagueName: "Comunidade Brasileira de Futebol",
    leagueShortName: "CBF",
    logoUrl: null,
    heroBannerUrl: null,
    heroTitle: "COMUNIDADE BRASILEIRA DE FUTEBOL",
    heroSubtitle: "A casa oficial da confedera\xE7\xE3o. Acompanhe clubes filiados, elencos, estat\xEDsticas oficiais e comunicados da diretoria.",
    heroBadge: "",
    theme: {
      primaryPink: "#FACC15",
      secondaryPurple: "#002776",
      accentBlue: "#10B981",
      bgBase: "#060A12",
      surfaceColor: "#0B1220",
      displayFont: "Barlow Condensed",
      bodyFont: "Plus Jakarta Sans",
      neonIntensity: 0.25
    },
    links: {
      discord: "",
      instagram: "",
      twitter: "",
      youtube: "",
      tiktok: "",
      twitch: "",
      email: ""
    },
    institutionalText: "Comunidade Brasileira de Futebol (CBF). Portal oficial de competi\xE7\xE3o, estat\xEDsticas, clubes filiados e regulamento da confedera\xE7\xE3o.",
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}
function toPublicAdmin(admin) {
  return {
    id: admin.id,
    username: admin.username,
    displayName: admin.displayName,
    role: admin.role,
    permissions: { ...admin.permissions },
    active: admin.active,
    mustChangePassword: admin.mustChangePassword,
    createdAt: admin.createdAt
  };
}
function mergeSettings(current, patch) {
  const nextLinks = patch.links ? {
    discord: sanitizeExternalUrlServer(patch.links.discord),
    instagram: sanitizeExternalUrlServer(patch.links.instagram),
    twitter: sanitizeExternalUrlServer(patch.links.twitter),
    youtube: sanitizeExternalUrlServer(patch.links.youtube),
    tiktok: sanitizeExternalUrlServer(patch.links.tiktok),
    twitch: sanitizeExternalUrlServer(patch.links.twitch),
    email: sanitizeEmailServer(patch.links.email)
  } : current.links;
  const nextTheme = patch.theme ? {
    primaryPink: isValidHexColorServer(patch.theme.primaryPink) ? patch.theme.primaryPink : current.theme.primaryPink,
    secondaryPurple: isValidHexColorServer(patch.theme.secondaryPurple) ? patch.theme.secondaryPurple : current.theme.secondaryPurple,
    accentBlue: isValidHexColorServer(patch.theme.accentBlue) ? patch.theme.accentBlue : current.theme.accentBlue,
    bgBase: isValidHexColorServer(patch.theme.bgBase) ? patch.theme.bgBase : current.theme.bgBase,
    surfaceColor: isValidHexColorServer(patch.theme.surfaceColor) ? patch.theme.surfaceColor : current.theme.surfaceColor,
    displayFont: asSafeString(patch.theme.displayFont, 60) || current.theme.displayFont,
    bodyFont: asSafeString(patch.theme.bodyFont, 60) || current.theme.bodyFont,
    neonIntensity: typeof patch.theme.neonIntensity === "number" && Number.isFinite(patch.theme.neonIntensity) ? Math.max(0, Math.min(1, patch.theme.neonIntensity)) : current.theme.neonIntensity
  } : current.theme;
  return {
    id: "default",
    leagueName: patch.leagueName !== void 0 ? asSafeString(patch.leagueName, 140) || current.leagueName : current.leagueName,
    leagueShortName: patch.leagueShortName !== void 0 ? asSafeString(patch.leagueShortName, 16) || current.leagueShortName : current.leagueShortName,
    logoUrl: patch.logoUrl !== void 0 ? sanitizeMediaUrl(patch.logoUrl) : current.logoUrl,
    heroBannerUrl: patch.heroBannerUrl !== void 0 ? sanitizeMediaUrl(patch.heroBannerUrl) : current.heroBannerUrl,
    heroTitle: patch.heroTitle !== void 0 ? asSafeString(patch.heroTitle, 180) || current.heroTitle : current.heroTitle,
    heroSubtitle: patch.heroSubtitle !== void 0 ? asSafeString(patch.heroSubtitle, 400) : current.heroSubtitle,
    heroBadge: patch.heroBadge !== void 0 ? asSafeString(patch.heroBadge, 80) : current.heroBadge,
    theme: nextTheme,
    links: nextLinks,
    institutionalText: patch.institutionalText !== void 0 ? asSafeString(patch.institutionalText, 500) : current.institutionalText,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
}
function stripMongoId(doc) {
  const copy = { ...doc };
  delete copy._id;
  return copy;
}
var globalCache = globalThis;
function getMongoDb(uri, dbName) {
  if (!globalCache.__wfclMongoCache) {
    globalCache.__wfclMongoCache = {};
  }
  if (!globalCache.__wfclMongoCache.clientPromise) {
    const client = new import_mongodb.MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8e3
    });
    globalCache.__wfclMongoCache.clientPromise = client.connect();
  }
  return globalCache.__wfclMongoCache.clientPromise.then((client) => client.db(dbName));
}
var MongoWfclStore = class {
  constructor(uri, dbName) {
    this.mode = "mongodb";
    this.uri = uri;
    this.dbName = dbName;
  }
  async db() {
    return getMongoDb(this.uri, this.dbName);
  }
  async colSettings() {
    return (await this.db()).collection("site_settings");
  }
  async colAdmins() {
    return (await this.db()).collection("admins");
  }
  async colNews() {
    return (await this.db()).collection("news");
  }
  async colClubs() {
    return (await this.db()).collection("clubs");
  }
  async colPlayers() {
    return (await this.db()).collection("players");
  }
  async ensureInitialized() {
    const db = await this.db();
    if (!globalCache.__wfclMongoCache?.indexesEnsured) {
      await Promise.all([
        db.collection("site_settings").createIndex({ id: 1 }, { unique: true }),
        db.collection("admins").createIndex({ id: 1 }, { unique: true }),
        db.collection("admins").createIndex({ username: 1 }, { unique: true }),
        db.collection("clubs").createIndex({ id: 1 }, { unique: true }),
        db.collection("clubs").createIndex({ name: 1 }),
        db.collection("players").createIndex({ id: 1 }, { unique: true }),
        db.collection("players").createIndex({ clubId: 1 }),
        db.collection("players").createIndex({ goals: -1 }),
        db.collection("players").createIndex({ assists: -1 }),
        db.collection("players").createIndex({ cleanSheets: -1 }),
        db.collection("news").createIndex({ id: 1 }, { unique: true }),
        db.collection("news").createIndex({ publishedAt: -1 })
      ]);
      if (globalCache.__wfclMongoCache) {
        globalCache.__wfclMongoCache.indexesEnsured = true;
      }
    }
    const settingsCol = await this.colSettings();
    const existingSettings = await settingsCol.findOne({ id: "default" });
    if (!existingSettings) {
      await settingsCol.insertOne(createDefaultSiteSettings());
    }
    const envPassword = process.env.WFCL_ADMIN_PASSWORD?.trim();
    if (envPassword && envPassword.length >= 6) {
      const adminsCol = await this.colAdmins();
      const existingMaster = await adminsCol.findOne({ username: "admin" });
      if (!existingMaster) {
        const { salt, hash } = hashServerPassword(envPassword);
        await adminsCol.insertOne({
          id: generateServerId(),
          username: "admin",
          displayName: "Diretoria CBF",
          passwordHash: hash,
          salt,
          role: "super_admin",
          permissions: { ...FULL_PERMISSIONS },
          active: true,
          mustChangePassword: false,
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        });
      }
    }
  }
  async needsAdminSetup() {
    const envPassword = process.env.WFCL_ADMIN_PASSWORD?.trim();
    if (envPassword && envPassword.length >= 6) {
      return false;
    }
    const count = await (await this.colAdmins()).countDocuments({});
    return count === 0;
  }
  async claimFirstAdmin(input) {
    const envPassword = process.env.WFCL_ADMIN_PASSWORD?.trim();
    if (envPassword && envPassword.length >= 6) {
      throw new Error("SETUP_LOCKED");
    }
    const adminsCol = await this.colAdmins();
    const count = await adminsCol.countDocuments({});
    if (count > 0) {
      throw new Error("SETUP_LOCKED");
    }
    const username = asSafeString(input.username, 40).toLowerCase();
    if (username.length < 3 || !/^[a-z0-9._-]+$/.test(username)) {
      throw new Error("USERNAME_TOO_SHORT");
    }
    if (typeof input.password !== "string" || input.password.length < 6) {
      throw new Error("PASSWORD_TOO_SHORT");
    }
    const { salt, hash } = hashServerPassword(input.password);
    const created = {
      id: generateServerId(),
      username,
      displayName: asSafeString(input.displayName, 80) || "Diretoria CBF",
      passwordHash: hash,
      salt,
      role: "super_admin",
      permissions: { ...FULL_PERMISSIONS },
      active: true,
      mustChangePassword: false,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await adminsCol.insertOne(created);
    return toPublicAdmin(created);
  }
  async authenticateAdmin(username, password) {
    const normalized = asSafeString(username, 64).toLowerCase();
    if (!normalized || typeof password !== "string") return null;
    const adminsCol = await this.colAdmins();
    const candidate = await adminsCol.findOne({ username: normalized });
    if (!candidate || !candidate.active) {
      return null;
    }
    const envPassword = process.env.WFCL_ADMIN_PASSWORD?.trim();
    if (normalized === "admin" && envPassword && envPassword.length >= 6) {
      const a = Buffer.from(password, "utf8");
      const b = Buffer.from(envPassword, "utf8");
      if (a.length === b.length && requireTimingSafeEqual(a, b)) {
        return toPublicAdmin(stripMongoId(candidate));
      }
      return null;
    }
    const ok = verifyServerPassword(password, candidate.salt, candidate.passwordHash);
    return ok ? toPublicAdmin(stripMongoId(candidate)) : null;
  }
  async getAdminById(id) {
    const found = await (await this.colAdmins()).findOne({ id });
    return found ? stripMongoId(found) : null;
  }
  async listPublicAdmins() {
    const docs = await (await this.colAdmins()).find({}).sort({ createdAt: 1 }).toArray();
    return docs.map((d) => toPublicAdmin(stripMongoId(d)));
  }
  async createAdmin(input) {
    const username = asSafeString(input.username, 40).toLowerCase();
    if (username.length < 3 || !/^[a-z0-9._-]+$/.test(username)) {
      throw new Error("USERNAME_TOO_SHORT");
    }
    if (typeof input.password !== "string" || input.password.length < 6) {
      throw new Error("PASSWORD_TOO_SHORT");
    }
    const adminsCol = await this.colAdmins();
    const exists = await adminsCol.findOne({ username });
    if (exists) {
      throw new Error("USERNAME_EXISTS");
    }
    const { salt, hash } = hashServerPassword(input.password);
    const role = input.role === "super_admin" ? "super_admin" : "admin";
    const created = {
      id: generateServerId(),
      username,
      displayName: asSafeString(input.displayName, 80) || username,
      passwordHash: hash,
      salt,
      role,
      permissions: role === "super_admin" ? { ...FULL_PERMISSIONS } : sanitizePermissions(input.permissions, {
        manageTheme: false,
        manageNews: true,
        manageClubs: true,
        managePlayers: true,
        manageStats: true,
        manageLinks: false,
        manageAdmins: false
      }),
      active: true,
      mustChangePassword: false,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await adminsCol.insertOne(created);
    return toPublicAdmin(created);
  }
  async updateAdmin(id, patch) {
    const adminsCol = await this.colAdmins();
    const all = (await adminsCol.find({}).toArray()).map(stripMongoId);
    const current = all.find((a) => a.id === id);
    if (!current) {
      throw new Error("ADMIN_NOT_FOUND");
    }
    const nextRole = patch.role === "super_admin" || patch.role === "admin" ? patch.role : current.role;
    const nextActive = typeof patch.active === "boolean" ? patch.active : current.active;
    const nextPermissions = nextRole === "super_admin" ? { ...FULL_PERMISSIONS } : sanitizePermissions(patch.permissions, current.permissions);
    const isCurrentlyMaster = current.active && current.role === "super_admin" && current.permissions.manageAdmins;
    const willRemainMaster = nextActive && nextRole === "super_admin" && nextPermissions.manageAdmins;
    if (isCurrentlyMaster && !willRemainMaster) {
      const otherMasters = all.filter(
        (a) => a.id !== id && a.active && a.role === "super_admin" && a.permissions.manageAdmins
      );
      if (otherMasters.length === 0) {
        throw new Error("LAST_SUPER_ADMIN_PROTECTED");
      }
    }
    let passwordHash = current.passwordHash;
    let salt = current.salt;
    let mustChangePassword = current.mustChangePassword;
    if (typeof patch.newPassword === "string" && patch.newPassword.length > 0) {
      if (patch.newPassword.length < 6) {
        throw new Error("PASSWORD_TOO_SHORT");
      }
      const nextCred = hashServerPassword(patch.newPassword);
      salt = nextCred.salt;
      passwordHash = nextCred.hash;
      mustChangePassword = false;
    }
    const updated = {
      ...current,
      displayName: asSafeString(patch.displayName, 80) || current.displayName,
      role: nextRole,
      permissions: nextPermissions,
      active: nextActive,
      passwordHash,
      salt,
      mustChangePassword
    };
    await adminsCol.replaceOne({ id }, updated);
    return toPublicAdmin(updated);
  }
  async changeOwnPassword(id, currentPassword, newPassword) {
    const adminsCol = await this.colAdmins();
    const existing = await adminsCol.findOne({ id });
    if (!existing) {
      throw new Error("ADMIN_NOT_FOUND");
    }
    const clean = stripMongoId(existing);
    if (!verifyServerPassword(currentPassword, clean.salt, clean.passwordHash)) {
      throw new Error("INVALID_CURRENT_PASSWORD");
    }
    if (typeof newPassword !== "string" || newPassword.length < 6) {
      throw new Error("PASSWORD_TOO_SHORT");
    }
    const nextCred = hashServerPassword(newPassword);
    const updated = {
      ...clean,
      salt: nextCred.salt,
      passwordHash: nextCred.hash,
      mustChangePassword: false
    };
    await adminsCol.replaceOne({ id }, updated);
    return toPublicAdmin(updated);
  }
  async deleteAdmin(id) {
    const adminsCol = await this.colAdmins();
    const all = (await adminsCol.find({}).toArray()).map(stripMongoId);
    const target = all.find((a) => a.id === id);
    if (!target) return;
    if (target.active && target.role === "super_admin" && target.permissions.manageAdmins) {
      const otherMasters = all.filter(
        (a) => a.id !== id && a.active && a.role === "super_admin" && a.permissions.manageAdmins
      );
      if (otherMasters.length === 0) {
        throw new Error("LAST_SUPER_ADMIN_PROTECTED");
      }
    }
    await adminsCol.deleteOne({ id });
  }
  async getSettings() {
    const found = await (await this.colSettings()).findOne({ id: "default" });
    return found ? stripMongoId(found) : createDefaultSiteSettings();
  }
  async updateSettings(patch) {
    const current = await this.getSettings();
    const updated = mergeSettings(current, patch);
    await (await this.colSettings()).replaceOne({ id: "default" }, updated, { upsert: true });
    return updated;
  }
  async listNews() {
    const docs = await (await this.colNews()).find({}).sort({ publishedAt: -1 }).toArray();
    return docs.map(stripMongoId);
  }
  async saveNews(input) {
    const col = await this.colNews();
    const existing = input.id ? await col.findOne({ id: input.id }) : null;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const item = {
      id: existing ? existing.id : generateServerId(),
      title: asSafeString(input.title, 220),
      summary: asSafeString(input.summary, 400),
      content: asSafeString(input.content, 2e4),
      category: input.category === "official" ? "official" : "news",
      featured: Boolean(input.featured),
      coverImageUrl: sanitizeMediaUrl(input.coverImageUrl),
      authorName: asSafeString(input.authorName, 80) || "CBF",
      publishedAt: input.publishedAt || existing?.publishedAt || now,
      updatedAt: now
    };
    await col.replaceOne({ id: item.id }, item, { upsert: true });
    return item;
  }
  async deleteNews(id) {
    await (await this.colNews()).deleteOne({ id });
  }
  async listClubs() {
    const docs = await (await this.colClubs()).find({}).sort({ name: 1 }).toArray();
    return docs.map(stripMongoId);
  }
  async saveClub(input) {
    const col = await this.colClubs();
    const existing = input.id ? await col.findOne({ id: input.id }) : null;
    const club = {
      id: existing ? existing.id : generateServerId(),
      name: asSafeString(input.name, 120),
      shortCode: asSafeString(input.shortCode, 4).toUpperCase(),
      country: asSafeString(input.country, 80),
      countryCode: asSafeString(input.countryCode, 2).toUpperCase(),
      crestUrl: sanitizeMediaUrl(input.crestUrl),
      managerName: asSafeString(input.managerName, 100),
      managerPhotoUrl: sanitizeMediaUrl(input.managerPhotoUrl),
      foundedInfo: asSafeString(input.foundedInfo, 60),
      createdAt: existing?.createdAt ?? (/* @__PURE__ */ new Date()).toISOString()
    };
    await col.replaceOne({ id: club.id }, club, { upsert: true });
    return club;
  }
  async deleteClubWithCascade(id) {
    await (await this.colPlayers()).deleteMany({ clubId: id });
    await (await this.colClubs()).deleteOne({ id });
  }
  async listPlayers() {
    const docs = await (await this.colPlayers()).find({}).sort({ name: 1 }).toArray();
    return docs.map(stripMongoId);
  }
  async savePlayer(input) {
    const col = await this.colPlayers();
    const existing = input.id ? await col.findOne({ id: input.id }) : null;
    const validPos = input.position === "GK" || input.position === "DEF" || input.position === "MID" || input.position === "FWD" || input.position === "ALL" ? input.position : "FWD";
    const player = {
      id: existing ? existing.id : generateServerId(),
      clubId: asSafeString(input.clubId, 100),
      name: asSafeString(input.name, 120),
      nickname: asSafeString(input.nickname, 60),
      position: validPos,
      shirtNumber: input.shirtNumber !== null && Number.isFinite(input.shirtNumber) ? Math.max(1, Math.min(99, Math.floor(input.shirtNumber))) : null,
      nationality: asSafeString(input.nationality, 80),
      photoUrl: sanitizeMediaUrl(input.photoUrl),
      goals: asSafeNonNegativeInt(input.goals),
      assists: asSafeNonNegativeInt(input.assists),
      gamesPlayed: asSafeNonNegativeInt(input.gamesPlayed),
      cleanSheets: validPos === "GK" ? asSafeNonNegativeInt(input.cleanSheets) : 0,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await col.replaceOne({ id: player.id }, player, { upsert: true });
    return player;
  }
  async updatePlayerStats(id, stats) {
    const col = await this.colPlayers();
    const existing = await col.findOne({ id });
    if (!existing) {
      throw new Error("PLAYER_NOT_FOUND");
    }
    const clean = stripMongoId(existing);
    return this.savePlayer({
      ...clean,
      goals: stats.goals,
      assists: stats.assists,
      gamesPlayed: stats.gamesPlayed,
      cleanSheets: clean.position === "GK" ? stats.cleanSheets : 0
    });
  }
  async deletePlayer(id) {
    await (await this.colPlayers()).deleteOne({ id });
  }
  async exportBackup() {
    const [site_settings, admins, news, clubs, players] = await Promise.all([
      this.getSettings(),
      (await this.colAdmins()).find({}).toArray(),
      this.listNews(),
      this.listClubs(),
      this.listPlayers()
    ]);
    return {
      version: 2,
      exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
      site_settings,
      admins: admins.map(stripMongoId),
      news,
      clubs,
      players
    };
  }
  async importBackup(backup) {
    const settingsCol = await this.colSettings();
    const newsCol = await this.colNews();
    const clubsCol = await this.colClubs();
    const playersCol = await this.colPlayers();
    await settingsCol.replaceOne(
      { id: "default" },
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
};
var MemoryWfclStore = class {
  constructor() {
    this.mode = "memory";
    this.settings = createDefaultSiteSettings();
    this.admins = /* @__PURE__ */ new Map();
    this.news = /* @__PURE__ */ new Map();
    this.clubs = /* @__PURE__ */ new Map();
    this.players = /* @__PURE__ */ new Map();
  }
  async ensureInitialized() {
    const envPassword = process.env.WFCL_ADMIN_PASSWORD?.trim();
    if (envPassword && envPassword.length >= 6) {
      const hasMaster = Array.from(this.admins.values()).some((a) => a.username === "admin");
      if (!hasMaster) {
        const { salt, hash } = hashServerPassword(envPassword);
        const master = {
          id: generateServerId(),
          username: "admin",
          displayName: "Diretoria CBF",
          passwordHash: hash,
          salt,
          role: "super_admin",
          permissions: { ...FULL_PERMISSIONS },
          active: true,
          mustChangePassword: false,
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        this.admins.set(master.id, master);
      }
    }
  }
  async needsAdminSetup() {
    const envPassword = process.env.WFCL_ADMIN_PASSWORD?.trim();
    if (envPassword && envPassword.length >= 6) return false;
    return this.admins.size === 0;
  }
  async claimFirstAdmin(input) {
    if (!await this.needsAdminSetup()) {
      throw new Error("SETUP_LOCKED");
    }
    const username = asSafeString(input.username, 40).toLowerCase();
    if (username.length < 3 || !/^[a-z0-9._-]+$/.test(username)) {
      throw new Error("USERNAME_TOO_SHORT");
    }
    if (typeof input.password !== "string" || input.password.length < 6) {
      throw new Error("PASSWORD_TOO_SHORT");
    }
    const { salt, hash } = hashServerPassword(input.password);
    const created = {
      id: generateServerId(),
      username,
      displayName: asSafeString(input.displayName, 80) || "Diretoria CBF",
      passwordHash: hash,
      salt,
      role: "super_admin",
      permissions: { ...FULL_PERMISSIONS },
      active: true,
      mustChangePassword: false,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.admins.set(created.id, created);
    return toPublicAdmin(created);
  }
  async authenticateAdmin(username, password) {
    const normalized = asSafeString(username, 64).toLowerCase();
    const candidate = Array.from(this.admins.values()).find((a) => a.username === normalized);
    if (!candidate || !candidate.active) return null;
    const envPassword = process.env.WFCL_ADMIN_PASSWORD?.trim();
    if (normalized === "admin" && envPassword && envPassword.length >= 6) {
      const a = Buffer.from(password, "utf8");
      const b = Buffer.from(envPassword, "utf8");
      if (a.length === b.length && requireTimingSafeEqual(a, b)) {
        return toPublicAdmin(candidate);
      }
      return null;
    }
    return verifyServerPassword(password, candidate.salt, candidate.passwordHash) ? toPublicAdmin(candidate) : null;
  }
  async getAdminById(id) {
    return this.admins.get(id) ?? null;
  }
  async listPublicAdmins() {
    return Array.from(this.admins.values()).sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map(toPublicAdmin);
  }
  async createAdmin(input) {
    const username = asSafeString(input.username, 40).toLowerCase();
    if (username.length < 3 || !/^[a-z0-9._-]+$/.test(username)) {
      throw new Error("USERNAME_TOO_SHORT");
    }
    if (typeof input.password !== "string" || input.password.length < 6) {
      throw new Error("PASSWORD_TOO_SHORT");
    }
    if (Array.from(this.admins.values()).some((a) => a.username === username)) {
      throw new Error("USERNAME_EXISTS");
    }
    const { salt, hash } = hashServerPassword(input.password);
    const role = input.role === "super_admin" ? "super_admin" : "admin";
    const created = {
      id: generateServerId(),
      username,
      displayName: asSafeString(input.displayName, 80) || username,
      passwordHash: hash,
      salt,
      role,
      permissions: role === "super_admin" ? { ...FULL_PERMISSIONS } : sanitizePermissions(input.permissions, {
        manageTheme: false,
        manageNews: true,
        manageClubs: true,
        managePlayers: true,
        manageStats: true,
        manageLinks: false,
        manageAdmins: false
      }),
      active: true,
      mustChangePassword: false,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.admins.set(created.id, created);
    return toPublicAdmin(created);
  }
  async updateAdmin(id, patch) {
    const current = this.admins.get(id);
    if (!current) throw new Error("ADMIN_NOT_FOUND");
    const nextRole = patch.role === "super_admin" || patch.role === "admin" ? patch.role : current.role;
    const nextActive = typeof patch.active === "boolean" ? patch.active : current.active;
    const nextPermissions = nextRole === "super_admin" ? { ...FULL_PERMISSIONS } : sanitizePermissions(patch.permissions, current.permissions);
    const isCurrentlyMaster = current.active && current.role === "super_admin" && current.permissions.manageAdmins;
    const willRemainMaster = nextActive && nextRole === "super_admin" && nextPermissions.manageAdmins;
    if (isCurrentlyMaster && !willRemainMaster) {
      const otherMasters = Array.from(this.admins.values()).filter(
        (a) => a.id !== id && a.active && a.role === "super_admin" && a.permissions.manageAdmins
      );
      if (otherMasters.length === 0) throw new Error("LAST_SUPER_ADMIN_PROTECTED");
    }
    let passwordHash = current.passwordHash;
    let salt = current.salt;
    let mustChangePassword = current.mustChangePassword;
    if (typeof patch.newPassword === "string" && patch.newPassword.length > 0) {
      if (patch.newPassword.length < 6) throw new Error("PASSWORD_TOO_SHORT");
      const nextCred = hashServerPassword(patch.newPassword);
      salt = nextCred.salt;
      passwordHash = nextCred.hash;
      mustChangePassword = false;
    }
    const updated = {
      ...current,
      displayName: asSafeString(patch.displayName, 80) || current.displayName,
      role: nextRole,
      permissions: nextPermissions,
      active: nextActive,
      passwordHash,
      salt,
      mustChangePassword
    };
    this.admins.set(id, updated);
    return toPublicAdmin(updated);
  }
  async changeOwnPassword(id, currentPassword, newPassword) {
    const existing = this.admins.get(id);
    if (!existing) throw new Error("ADMIN_NOT_FOUND");
    if (!verifyServerPassword(currentPassword, existing.salt, existing.passwordHash)) {
      throw new Error("INVALID_CURRENT_PASSWORD");
    }
    if (typeof newPassword !== "string" || newPassword.length < 6) {
      throw new Error("PASSWORD_TOO_SHORT");
    }
    const nextCred = hashServerPassword(newPassword);
    const updated = {
      ...existing,
      salt: nextCred.salt,
      passwordHash: nextCred.hash,
      mustChangePassword: false
    };
    this.admins.set(id, updated);
    return toPublicAdmin(updated);
  }
  async deleteAdmin(id) {
    const target = this.admins.get(id);
    if (!target) return;
    if (target.active && target.role === "super_admin" && target.permissions.manageAdmins) {
      const otherMasters = Array.from(this.admins.values()).filter(
        (a) => a.id !== id && a.active && a.role === "super_admin" && a.permissions.manageAdmins
      );
      if (otherMasters.length === 0) throw new Error("LAST_SUPER_ADMIN_PROTECTED");
    }
    this.admins.delete(id);
  }
  async getSettings() {
    return this.settings;
  }
  async updateSettings(patch) {
    this.settings = mergeSettings(this.settings, patch);
    return this.settings;
  }
  async listNews() {
    return Array.from(this.news.values()).sort(
      (a, b) => b.publishedAt.localeCompare(a.publishedAt)
    );
  }
  async saveNews(input) {
    const existing = input.id ? this.news.get(input.id) : void 0;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const item = {
      id: existing?.id ?? generateServerId(),
      title: asSafeString(input.title, 220),
      summary: asSafeString(input.summary, 400),
      content: asSafeString(input.content, 2e4),
      category: input.category === "official" ? "official" : "news",
      featured: Boolean(input.featured),
      coverImageUrl: sanitizeMediaUrl(input.coverImageUrl),
      authorName: asSafeString(input.authorName, 80) || "CBF",
      publishedAt: input.publishedAt || existing?.publishedAt || now,
      updatedAt: now
    };
    this.news.set(item.id, item);
    return item;
  }
  async deleteNews(id) {
    this.news.delete(id);
  }
  async listClubs() {
    return Array.from(this.clubs.values()).sort((a, b) => a.name.localeCompare(b.name));
  }
  async saveClub(input) {
    const existing = input.id ? this.clubs.get(input.id) : void 0;
    const club = {
      id: existing?.id ?? generateServerId(),
      name: asSafeString(input.name, 120),
      shortCode: asSafeString(input.shortCode, 4).toUpperCase(),
      country: asSafeString(input.country, 80),
      countryCode: asSafeString(input.countryCode, 2).toUpperCase(),
      crestUrl: sanitizeMediaUrl(input.crestUrl),
      managerName: asSafeString(input.managerName, 100),
      managerPhotoUrl: sanitizeMediaUrl(input.managerPhotoUrl),
      foundedInfo: asSafeString(input.foundedInfo, 60),
      createdAt: existing?.createdAt ?? (/* @__PURE__ */ new Date()).toISOString()
    };
    this.clubs.set(club.id, club);
    return club;
  }
  async deleteClubWithCascade(id) {
    for (const player of this.players.values()) {
      if (player.clubId === id) {
        this.players.delete(player.id);
      }
    }
    this.clubs.delete(id);
  }
  async listPlayers() {
    return Array.from(this.players.values()).sort((a, b) => a.name.localeCompare(b.name));
  }
  async savePlayer(input) {
    const existing = input.id ? this.players.get(input.id) : void 0;
    const validPos = input.position === "GK" || input.position === "DEF" || input.position === "MID" || input.position === "FWD" || input.position === "ALL" ? input.position : "FWD";
    const player = {
      id: existing?.id ?? generateServerId(),
      clubId: asSafeString(input.clubId, 100),
      name: asSafeString(input.name, 120),
      nickname: asSafeString(input.nickname, 60),
      position: validPos,
      shirtNumber: input.shirtNumber !== null && Number.isFinite(input.shirtNumber) ? Math.max(1, Math.min(99, Math.floor(input.shirtNumber))) : null,
      nationality: asSafeString(input.nationality, 80),
      photoUrl: sanitizeMediaUrl(input.photoUrl),
      goals: asSafeNonNegativeInt(input.goals),
      assists: asSafeNonNegativeInt(input.assists),
      gamesPlayed: asSafeNonNegativeInt(input.gamesPlayed),
      cleanSheets: validPos === "GK" ? asSafeNonNegativeInt(input.cleanSheets) : 0,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.players.set(player.id, player);
    return player;
  }
  async updatePlayerStats(id, stats) {
    const existing = this.players.get(id);
    if (!existing) throw new Error("PLAYER_NOT_FOUND");
    return this.savePlayer({
      ...existing,
      goals: stats.goals,
      assists: stats.assists,
      gamesPlayed: stats.gamesPlayed,
      cleanSheets: existing.position === "GK" ? stats.cleanSheets : 0
    });
  }
  async deletePlayer(id) {
    this.players.delete(id);
  }
  async exportBackup() {
    return {
      version: 2,
      exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
      site_settings: this.settings,
      admins: Array.from(this.admins.values()),
      news: await this.listNews(),
      clubs: await this.listClubs(),
      players: await this.listPlayers()
    };
  }
  async importBackup(backup) {
    this.settings = mergeSettings(createDefaultSiteSettings(), backup.site_settings);
    this.clubs.clear();
    this.players.clear();
    this.news.clear();
    for (const c of backup.clubs) await this.saveClub(c);
    for (const p of backup.players) await this.savePlayer(p);
    for (const n of backup.news) await this.saveNews(n);
  }
};
function requireTimingSafeEqual(a, b) {
  return import_node_crypto2.default.timingSafeEqual(a, b);
}
var cachedStore = null;
function getWfclStore() {
  if (cachedStore) return cachedStore;
  const mongoUri = process.env.MONGODB_URI?.trim();
  const dbName = process.env.MONGODB_DB?.trim() || "WFCL";
  if (mongoUri) {
    cachedStore = new MongoWfclStore(mongoUri, dbName);
  } else {
    cachedStore = new MemoryWfclStore();
  }
  return cachedStore;
}

// ../../.gemini/antigravity/brain/81f8db75-5444-41c1-82b1-c03707b5d003/scratch/cbf-bot-repo/web/server/app.ts
function hasPerm(admin, key) {
  if (!admin.active) return false;
  if (admin.role === "super_admin") return true;
  return Boolean(admin.permissions[key]);
}
function mapErrorStatus(code) {
  switch (code) {
    case "SETUP_LOCKED":
    case "USERNAME_EXISTS":
      return 409;
    case "USERNAME_TOO_SHORT":
    case "PASSWORD_TOO_SHORT":
    case "INVALID_INPUT":
      return 400;
    case "INVALID_CURRENT_PASSWORD":
      return 401;
    case "LAST_SUPER_ADMIN_PROTECTED":
    case "FORBIDDEN":
      return 403;
    case "ADMIN_NOT_FOUND":
    case "PLAYER_NOT_FOUND":
      return 404;
    default:
      return 500;
  }
}
function createApiApp(injectedStore) {
  const app = (0, import_express.default)();
  app.disable("x-powered-by");
  app.use(import_express.default.json({ limit: "6mb" }));
  const store = injectedStore ?? getWfclStore();
  app.use("/api", async (_req, res, next) => {
    try {
      await store.ensureInitialized();
      next();
    } catch (err) {
      console.error("[wfcl] ensureInitialized failed:", err);
      res.status(503).json({ error: "DATABASE_UNAVAILABLE" });
    }
  });
  const requireAuth = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({ error: "UNAUTHORIZED" });
      return;
    }
    const token = authHeader.slice("Bearer ".length).trim();
    const payload = verifySessionToken(token);
    if (!payload) {
      res.status(401).json({ error: "INVALID_TOKEN" });
      return;
    }
    const account = await store.getAdminById(payload.sub);
    if (!account || !account.active) {
      res.status(401).json({ error: "UNAUTHORIZED" });
      return;
    }
    req.adminAccount = toPublicAdmin(account);
    next();
  };
  const requirePermission = (perm) => (req, res, next) => {
    if (!req.adminAccount || !hasPerm(req.adminAccount, perm)) {
      res.status(403).json({ error: "FORBIDDEN" });
      return;
    }
    next();
  };
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, storage: store.mode });
  });
  app.get("/api/bootstrap", async (_req, res) => {
    try {
      const [settings, news, clubs, players, needsAdminSetup] = await Promise.all([
        store.getSettings(),
        store.listNews(),
        store.listClubs(),
        store.listPlayers(),
        store.needsAdminSetup()
      ]);
      res.json({
        settings,
        news,
        clubs,
        players,
        needsAdminSetup
      });
    } catch {
      res.status(500).json({ error: "BOOTSTRAP_FAILED" });
    }
  });
  app.post("/api/auth/setup", async (req, res) => {
    try {
      if (!isPlainRecord(req.body)) {
        res.status(400).json({ error: "INVALID_INPUT" });
        return;
      }
      const username = asSafeString(req.body.username, 40) || "admin";
      const displayName = asSafeString(req.body.displayName, 80) || "Diretoria CBF";
      const password = typeof req.body.password === "string" ? req.body.password : "";
      const admin = await store.claimFirstAdmin({ username, displayName, password });
      const token = signSessionToken({
        sub: admin.id,
        username: admin.username,
        role: admin.role
      });
      res.status(201).json({ token, admin });
    } catch (err) {
      const code = err instanceof Error ? err.message : "SETUP_FAILED";
      res.status(mapErrorStatus(code)).json({ error: code });
    }
  });
  app.post("/api/auth/login", async (req, res) => {
    try {
      if (!isPlainRecord(req.body)) {
        res.status(400).json({ error: "INVALID_INPUT" });
        return;
      }
      const username = typeof req.body.username === "string" ? req.body.username : "";
      const password = typeof req.body.password === "string" ? req.body.password : "";
      const admin = await store.authenticateAdmin(username, password);
      if (!admin) {
        res.status(401).json({ error: "INVALID_CREDENTIALS" });
        return;
      }
      const token = signSessionToken({
        sub: admin.id,
        username: admin.username,
        role: admin.role
      });
      res.json({ token, admin });
    } catch {
      res.status(500).json({ error: "LOGIN_FAILED" });
    }
  });
  app.get("/api/auth/me", requireAuth, (req, res) => {
    res.json({ admin: req.adminAccount });
  });
  app.put("/api/settings", requireAuth, async (req, res) => {
    try {
      if (!isPlainRecord(req.body) || !req.adminAccount) {
        res.status(400).json({ error: "INVALID_INPUT" });
        return;
      }
      const patch = req.body;
      const touchesLinks = patch.links !== void 0 || patch.institutionalText !== void 0 || patch.leagueName !== void 0 || patch.leagueShortName !== void 0;
      const touchesTheme = patch.theme !== void 0 || patch.logoUrl !== void 0 || patch.heroBannerUrl !== void 0 || patch.heroTitle !== void 0 || patch.heroSubtitle !== void 0 || patch.heroBadge !== void 0;
      if (touchesLinks && !hasPerm(req.adminAccount, "manageLinks") && !hasPerm(req.adminAccount, "manageTheme")) {
        res.status(403).json({ error: "FORBIDDEN" });
        return;
      }
      if (touchesTheme && !hasPerm(req.adminAccount, "manageTheme") && !hasPerm(req.adminAccount, "manageLinks")) {
        res.status(403).json({ error: "FORBIDDEN" });
        return;
      }
      const updated = await store.updateSettings(patch);
      res.json(updated);
    } catch {
      res.status(500).json({ error: "SETTINGS_UPDATE_FAILED" });
    }
  });
  app.post(
    "/api/news",
    requireAuth,
    requirePermission("manageNews"),
    async (req, res) => {
      try {
        if (!isPlainRecord(req.body)) {
          res.status(400).json({ error: "INVALID_INPUT" });
          return;
        }
        const title = asSafeString(req.body.title, 220);
        const content = asSafeString(req.body.content, 2e4);
        if (!title || !content) {
          res.status(400).json({ error: "INVALID_INPUT" });
          return;
        }
        const saved = await store.saveNews({
          id: req.body.id ? asSafeId(req.body.id) ?? void 0 : void 0,
          title,
          summary: asSafeString(req.body.summary, 400),
          content,
          category: req.body.category === "official" ? "official" : "news",
          featured: Boolean(req.body.featured),
          coverImageUrl: typeof req.body.coverImageUrl === "string" ? req.body.coverImageUrl : null,
          authorName: asSafeString(req.body.authorName, 80) || req.adminAccount?.displayName || "CBF"
        });
        res.json(saved);
      } catch {
        res.status(500).json({ error: "NEWS_SAVE_FAILED" });
      }
    }
  );
  app.delete(
    "/api/news/:id",
    requireAuth,
    requirePermission("manageNews"),
    async (req, res) => {
      const id = asSafeId(req.params.id);
      if (!id) {
        res.status(400).json({ error: "INVALID_INPUT" });
        return;
      }
      await store.deleteNews(id);
      res.json({ deleted: true });
    }
  );
  app.post(
    "/api/clubs",
    requireAuth,
    requirePermission("manageClubs"),
    async (req, res) => {
      try {
        if (!isPlainRecord(req.body)) {
          res.status(400).json({ error: "INVALID_INPUT" });
          return;
        }
        const name = asSafeString(req.body.name, 120);
        if (!name) {
          res.status(400).json({ error: "INVALID_INPUT" });
          return;
        }
        const saved = await store.saveClub({
          id: req.body.id ? asSafeId(req.body.id) ?? void 0 : void 0,
          name,
          shortCode: asSafeString(req.body.shortCode, 4),
          country: asSafeString(req.body.country, 80),
          countryCode: asSafeString(req.body.countryCode, 2),
          crestUrl: typeof req.body.crestUrl === "string" ? req.body.crestUrl : null,
          managerName: asSafeString(req.body.managerName, 100),
          managerPhotoUrl: typeof req.body.managerPhotoUrl === "string" ? req.body.managerPhotoUrl : null,
          foundedInfo: asSafeString(req.body.foundedInfo, 60)
        });
        res.json(saved);
      } catch {
        res.status(500).json({ error: "CLUB_SAVE_FAILED" });
      }
    }
  );
  app.delete(
    "/api/clubs/:id",
    requireAuth,
    requirePermission("manageClubs"),
    async (req, res) => {
      const id = asSafeId(req.params.id);
      if (!id) {
        res.status(400).json({ error: "INVALID_INPUT" });
        return;
      }
      await store.deleteClubWithCascade(id);
      res.json({ deleted: true });
    }
  );
  app.post(
    "/api/players",
    requireAuth,
    requirePermission("managePlayers"),
    async (req, res) => {
      try {
        if (!isPlainRecord(req.body)) {
          res.status(400).json({ error: "INVALID_INPUT" });
          return;
        }
        const name = asSafeString(req.body.name, 120);
        const clubId = asSafeId(req.body.clubId);
        if (!name || !clubId) {
          res.status(400).json({ error: "INVALID_INPUT" });
          return;
        }
        const rawShirt = req.body.shirtNumber;
        const shirtNumber = rawShirt === null || rawShirt === void 0 || rawShirt === "" ? null : Number(rawShirt);
        const saved = await store.savePlayer({
          id: req.body.id ? asSafeId(req.body.id) ?? void 0 : void 0,
          clubId,
          name,
          nickname: asSafeString(req.body.nickname, 60),
          position: req.body.position ?? "FWD",
          shirtNumber: shirtNumber !== null && Number.isFinite(shirtNumber) ? shirtNumber : null,
          nationality: asSafeString(req.body.nationality, 80),
          photoUrl: typeof req.body.photoUrl === "string" ? req.body.photoUrl : null,
          goals: asSafeNonNegativeInt(req.body.goals),
          assists: asSafeNonNegativeInt(req.body.assists),
          gamesPlayed: asSafeNonNegativeInt(req.body.gamesPlayed),
          cleanSheets: asSafeNonNegativeInt(req.body.cleanSheets)
        });
        res.json(saved);
      } catch {
        res.status(500).json({ error: "PLAYER_SAVE_FAILED" });
      }
    }
  );
  app.patch(
    "/api/players/:id/stats",
    requireAuth,
    async (req, res) => {
      if (!req.adminAccount || !hasPerm(req.adminAccount, "manageStats") && !hasPerm(req.adminAccount, "managePlayers")) {
        res.status(403).json({ error: "FORBIDDEN" });
        return;
      }
      const id = asSafeId(req.params.id);
      if (!id || !isPlainRecord(req.body)) {
        res.status(400).json({ error: "INVALID_INPUT" });
        return;
      }
      try {
        const saved = await store.updatePlayerStats(id, {
          goals: asSafeNonNegativeInt(req.body.goals),
          assists: asSafeNonNegativeInt(req.body.assists),
          gamesPlayed: asSafeNonNegativeInt(req.body.gamesPlayed),
          cleanSheets: asSafeNonNegativeInt(req.body.cleanSheets)
        });
        res.json(saved);
      } catch (err) {
        const code = err instanceof Error ? err.message : "STATS_UPDATE_FAILED";
        res.status(mapErrorStatus(code)).json({ error: code });
      }
    }
  );
  app.delete(
    "/api/players/:id",
    requireAuth,
    requirePermission("managePlayers"),
    async (req, res) => {
      const id = asSafeId(req.params.id);
      if (!id) {
        res.status(400).json({ error: "INVALID_INPUT" });
        return;
      }
      await store.deletePlayer(id);
      res.json({ deleted: true });
    }
  );
  app.get("/api/admins", requireAuth, async (req, res) => {
    if (!req.adminAccount) {
      res.status(401).json({ error: "UNAUTHORIZED" });
      return;
    }
    if (!hasPerm(req.adminAccount, "manageAdmins")) {
      res.json([req.adminAccount]);
      return;
    }
    const list = await store.listPublicAdmins();
    res.json(list);
  });
  app.post(
    "/api/admins",
    requireAuth,
    requirePermission("manageAdmins"),
    async (req, res) => {
      try {
        if (!isPlainRecord(req.body)) {
          res.status(400).json({ error: "INVALID_INPUT" });
          return;
        }
        const created = await store.createAdmin({
          username: asSafeString(req.body.username, 40),
          displayName: asSafeString(req.body.displayName, 80),
          password: typeof req.body.password === "string" ? req.body.password : "",
          role: req.body.role === "super_admin" ? "super_admin" : "admin",
          permissions: sanitizePermissions(req.body.permissions, {
            manageTheme: false,
            manageNews: true,
            manageClubs: true,
            managePlayers: true,
            manageStats: true,
            manageLinks: false,
            manageAdmins: false
          })
        });
        res.status(201).json(created);
      } catch (err) {
        const code = err instanceof Error ? err.message : "ADMIN_CREATE_FAILED";
        res.status(mapErrorStatus(code)).json({ error: code });
      }
    }
  );
  app.patch(
    "/api/admins/me/password",
    requireAuth,
    async (req, res) => {
      try {
        if (!req.adminAccount || !isPlainRecord(req.body)) {
          res.status(400).json({ error: "INVALID_INPUT" });
          return;
        }
        const currentPassword = typeof req.body.currentPassword === "string" ? req.body.currentPassword : "";
        const newPassword = typeof req.body.newPassword === "string" ? req.body.newPassword : "";
        const updated = await store.changeOwnPassword(
          req.adminAccount.id,
          currentPassword,
          newPassword
        );
        res.json(updated);
      } catch (err) {
        const code = err instanceof Error ? err.message : "PASSWORD_UPDATE_FAILED";
        res.status(mapErrorStatus(code)).json({ error: code });
      }
    }
  );
  app.patch(
    "/api/admins/:id",
    requireAuth,
    requirePermission("manageAdmins"),
    async (req, res) => {
      const id = asSafeId(req.params.id);
      if (!id || !isPlainRecord(req.body)) {
        res.status(400).json({ error: "INVALID_INPUT" });
        return;
      }
      try {
        const updated = await store.updateAdmin(id, {
          displayName: typeof req.body.displayName === "string" ? req.body.displayName : void 0,
          role: req.body.role === "super_admin" || req.body.role === "admin" ? req.body.role : void 0,
          active: typeof req.body.active === "boolean" ? req.body.active : void 0,
          permissions: isPlainRecord(req.body.permissions) ? sanitizePermissions(req.body.permissions, {
            manageTheme: false,
            manageNews: false,
            manageClubs: false,
            managePlayers: false,
            manageStats: false,
            manageLinks: false,
            manageAdmins: false
          }) : void 0,
          newPassword: typeof req.body.newPassword === "string" ? req.body.newPassword : void 0
        });
        res.json(updated);
      } catch (err) {
        const code = err instanceof Error ? err.message : "ADMIN_UPDATE_FAILED";
        res.status(mapErrorStatus(code)).json({ error: code });
      }
    }
  );
  app.delete(
    "/api/admins/:id",
    requireAuth,
    requirePermission("manageAdmins"),
    async (req, res) => {
      const id = asSafeId(req.params.id);
      if (!id) {
        res.status(400).json({ error: "INVALID_INPUT" });
        return;
      }
      try {
        await store.deleteAdmin(id);
        res.json({ deleted: true });
      } catch (err) {
        const code = err instanceof Error ? err.message : "ADMIN_DELETE_FAILED";
        res.status(mapErrorStatus(code)).json({ error: code });
      }
    }
  );
  app.get("/api/backup/export", requireAuth, async (_req, res) => {
    const payload = await store.exportBackup();
    res.json(payload);
  });
  app.post("/api/backup/import", requireAuth, async (req, res) => {
    if (!req.adminAccount || req.adminAccount.role !== "super_admin") {
      res.status(403).json({ error: "FORBIDDEN" });
      return;
    }
    if (!isPlainRecord(req.body) || !isPlainRecord(req.body.site_settings) || !Array.isArray(req.body.news) || !Array.isArray(req.body.clubs) || !Array.isArray(req.body.players)) {
      res.status(400).json({ error: "INVALID_BACKUP" });
      return;
    }
    await store.importBackup(req.body);
    res.json({ imported: true });
  });
  app.get("/api/roblox/user/:username", async (req, res) => {
    const rawUsername = String(req.params.username || "").trim();
    if (!rawUsername) {
      res.status(400).json({ error: "USERNAME_REQUIRED" });
      return;
    }
    try {
      const userRes = await fetch("https://users.roblox.com/v1/usernames/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usernames: [rawUsername], excludeBannedUsers: false })
      });
      if (!userRes.ok) {
        res.status(502).json({ error: "ROBLOX_API_ERROR" });
        return;
      }
      const userData = await userRes.json();
      const user = userData.data?.[0];
      if (!user) {
        res.status(404).json({ error: "ROBLOX_USER_NOT_FOUND" });
        return;
      }
      let avatarUrl = null;
      const thumbRes = await fetch(
        `https://thumbnails.roblox.com/v1/users/avatar?userIds=${user.id}&size=420x420&format=Png&isCircular=false`
      );
      if (thumbRes.ok) {
        const thumbData = await thumbRes.json();
        avatarUrl = thumbData.data?.[0]?.imageUrl || null;
      }
      res.json({
        id: user.id,
        username: user.name,
        displayName: user.displayName,
        avatarUrl
      });
    } catch {
      res.status(502).json({ error: "ROBLOX_SYNC_FAILED" });
    }
  });
  return app;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  createApiApp
});
