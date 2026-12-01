import express, { type NextFunction, type Request, type Response } from 'express';
import type {
  AdminPermissions,
  AdminRole,
  DatabaseBackup,
  NewsCategory,
  PlayerPosition,
  PublicAdminAccount,
} from '../src/types/wfcl';
import {
  asSafeId,
  asSafeNonNegativeInt,
  asSafeString,
  isPlainRecord,
  sanitizePermissions,
  signSessionToken,
  verifySessionToken,
} from './security.js';
import { getWfclStore, toPublicAdmin, type WfclStore } from './store.js';

interface AuthenticatedRequest extends Request {
  adminAccount?: PublicAdminAccount;
}

function hasPerm(admin: PublicAdminAccount, key: keyof AdminPermissions): boolean {
  if (!admin.active) return false;
  if (admin.role === 'super_admin') return true;
  return Boolean(admin.permissions[key]);
}

function mapErrorStatus(code: string): number {
  switch (code) {
    case 'SETUP_LOCKED':
    case 'USERNAME_EXISTS':
      return 409;
    case 'USERNAME_TOO_SHORT':
    case 'PASSWORD_TOO_SHORT':
    case 'INVALID_INPUT':
      return 400;
    case 'INVALID_CURRENT_PASSWORD':
      return 401;
    case 'LAST_SUPER_ADMIN_PROTECTED':
    case 'FORBIDDEN':
      return 403;
    case 'ADMIN_NOT_FOUND':
    case 'PLAYER_NOT_FOUND':
      return 404;
    default:
      return 500;
  }
}

export function createApiApp(injectedStore?: WfclStore): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '6mb' }));

  const store = injectedStore ?? getWfclStore();

  // Ensure DB indexes & default settings before handling any /api request
  app.use('/api', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      await store.ensureInitialized();
      next();
    } catch (err) {
      console.error('[wfcl] ensureInitialized failed:', err);
      res.status(503).json({ error: 'DATABASE_UNAVAILABLE' });
    }
  });

  const requireAuth = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'UNAUTHORIZED' });
      return;
    }
    const token = authHeader.slice('Bearer '.length).trim();
    const payload = verifySessionToken(token);
    if (!payload) {
      res.status(401).json({ error: 'INVALID_TOKEN' });
      return;
    }
    const account = await store.getAdminById(payload.sub);
    if (!account || !account.active) {
      res.status(401).json({ error: 'UNAUTHORIZED' });
      return;
    }
    req.adminAccount = toPublicAdmin(account);
    next();
  };

  const requirePermission =
    (perm: keyof AdminPermissions) =>
    (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
      if (!req.adminAccount || !hasPerm(req.adminAccount, perm)) {
        res.status(403).json({ error: 'FORBIDDEN' });
        return;
      }
      next();
    };

  /* ==================== PUBLIC READ ENDPOINTS ==================== */

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, storage: store.mode });
  });

  app.get('/api/bootstrap', async (_req: Request, res: Response) => {
    try {
      const [settings, news, clubs, players, needsAdminSetup] = await Promise.all([
        store.getSettings(),
        store.listNews(),
        store.listClubs(),
        store.listPlayers(),
        store.needsAdminSetup(),
      ]);
      res.json({
        settings,
        news,
        clubs,
        players,
        needsAdminSetup,
      });
    } catch {
      res.status(500).json({ error: 'BOOTSTRAP_FAILED' });
    }
  });

  /* ==================== AUTH ENDPOINTS ==================== */

  app.post('/api/auth/setup', async (req: Request, res: Response) => {
    try {
      if (!isPlainRecord(req.body)) {
        res.status(400).json({ error: 'INVALID_INPUT' });
        return;
      }
      const username = asSafeString(req.body.username, 40) || 'admin';
      const displayName = asSafeString(req.body.displayName, 80) || 'Diretoria CBF';
      const password = typeof req.body.password === 'string' ? req.body.password : '';

      const admin = await store.claimFirstAdmin({ username, displayName, password });
      const token = signSessionToken({
        sub: admin.id,
        username: admin.username,
        role: admin.role,
      });
      res.status(201).json({ token, admin });
    } catch (err) {
      const code = err instanceof Error ? err.message : 'SETUP_FAILED';
      res.status(mapErrorStatus(code)).json({ error: code });
    }
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      if (!isPlainRecord(req.body)) {
        res.status(400).json({ error: 'INVALID_INPUT' });
        return;
      }
      const username = typeof req.body.username === 'string' ? req.body.username : '';
      const password = typeof req.body.password === 'string' ? req.body.password : '';
      const admin = await store.authenticateAdmin(username, password);
      if (!admin) {
        res.status(401).json({ error: 'INVALID_CREDENTIALS' });
        return;
      }
      const token = signSessionToken({
        sub: admin.id,
        username: admin.username,
        role: admin.role,
      });
      res.json({ token, admin });
    } catch {
      res.status(500).json({ error: 'LOGIN_FAILED' });
    }
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ admin: req.adminAccount });
  });

  /* ==================== SETTINGS (THEME & LINKS) ==================== */

  app.put('/api/settings', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!isPlainRecord(req.body) || !req.adminAccount) {
        res.status(400).json({ error: 'INVALID_INPUT' });
        return;
      }
      const patch = req.body;
      const touchesLinks =
        patch.links !== undefined ||
        patch.institutionalText !== undefined ||
        patch.leagueName !== undefined ||
        patch.leagueShortName !== undefined;
      const touchesTheme =
        patch.theme !== undefined ||
        patch.logoUrl !== undefined ||
        patch.heroBannerUrl !== undefined ||
        patch.heroTitle !== undefined ||
        patch.heroSubtitle !== undefined ||
        patch.heroBadge !== undefined;

      if (touchesLinks && !hasPerm(req.adminAccount, 'manageLinks') && !hasPerm(req.adminAccount, 'manageTheme')) {
        res.status(403).json({ error: 'FORBIDDEN' });
        return;
      }
      if (touchesTheme && !hasPerm(req.adminAccount, 'manageTheme') && !hasPerm(req.adminAccount, 'manageLinks')) {
        res.status(403).json({ error: 'FORBIDDEN' });
        return;
      }

      const updated = await store.updateSettings(patch);
      res.json(updated);
    } catch {
      res.status(500).json({ error: 'SETTINGS_UPDATE_FAILED' });
    }
  });

  /* ==================== NEWS CRUD ==================== */

  app.post(
    '/api/news',
    requireAuth,
    requirePermission('manageNews'),
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        if (!isPlainRecord(req.body)) {
          res.status(400).json({ error: 'INVALID_INPUT' });
          return;
        }
        const title = asSafeString(req.body.title, 220);
        const content = asSafeString(req.body.content, 20000);
        if (!title || !content) {
          res.status(400).json({ error: 'INVALID_INPUT' });
          return;
        }
        const saved = await store.saveNews({
          id: req.body.id ? (asSafeId(req.body.id) ?? undefined) : undefined,
          title,
          summary: asSafeString(req.body.summary, 400),
          content,
          category: (req.body.category === 'official' ? 'official' : 'news') as NewsCategory,
          featured: Boolean(req.body.featured),
          coverImageUrl:
            typeof req.body.coverImageUrl === 'string' ? req.body.coverImageUrl : null,
          authorName:
            asSafeString(req.body.authorName, 80) || req.adminAccount?.displayName || 'CBF',
        });
        res.json(saved);
      } catch {
        res.status(500).json({ error: 'NEWS_SAVE_FAILED' });
      }
    }
  );

  app.delete(
    '/api/news/:id',
    requireAuth,
    requirePermission('manageNews'),
    async (req: Request, res: Response) => {
      const id = asSafeId(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'INVALID_INPUT' });
        return;
      }
      await store.deleteNews(id);
      res.json({ deleted: true });
    }
  );

  /* ==================== CLUBS CRUD ==================== */

  app.post(
    '/api/clubs',
    requireAuth,
    requirePermission('manageClubs'),
    async (req: Request, res: Response) => {
      try {
        if (!isPlainRecord(req.body)) {
          res.status(400).json({ error: 'INVALID_INPUT' });
          return;
        }
        const name = asSafeString(req.body.name, 120);
        if (!name) {
          res.status(400).json({ error: 'INVALID_INPUT' });
          return;
        }
        const saved = await store.saveClub({
          id: req.body.id ? (asSafeId(req.body.id) ?? undefined) : undefined,
          name,
          shortCode: asSafeString(req.body.shortCode, 4),
          country: asSafeString(req.body.country, 80),
          countryCode: asSafeString(req.body.countryCode, 2),
          crestUrl: typeof req.body.crestUrl === 'string' ? req.body.crestUrl : null,
          managerName: asSafeString(req.body.managerName, 100),
          managerPhotoUrl:
            typeof req.body.managerPhotoUrl === 'string' ? req.body.managerPhotoUrl : null,
          foundedInfo: asSafeString(req.body.foundedInfo, 60),
        });
        res.json(saved);
      } catch {
        res.status(500).json({ error: 'CLUB_SAVE_FAILED' });
      }
    }
  );

  app.delete(
    '/api/clubs/:id',
    requireAuth,
    requirePermission('manageClubs'),
    async (req: Request, res: Response) => {
      const id = asSafeId(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'INVALID_INPUT' });
        return;
      }
      await store.deleteClubWithCascade(id);
      res.json({ deleted: true });
    }
  );

  /* ==================== PLAYERS & STATS CRUD ==================== */

  app.post(
    '/api/players',
    requireAuth,
    requirePermission('managePlayers'),
    async (req: Request, res: Response) => {
      try {
        if (!isPlainRecord(req.body)) {
          res.status(400).json({ error: 'INVALID_INPUT' });
          return;
        }
        const name = asSafeString(req.body.name, 120);
        const clubId = asSafeId(req.body.clubId);
        if (!name || !clubId) {
          res.status(400).json({ error: 'INVALID_INPUT' });
          return;
        }
        const rawShirt = req.body.shirtNumber;
        const shirtNumber =
          rawShirt === null || rawShirt === undefined || rawShirt === ''
            ? null
            : Number(rawShirt);

        const saved = await store.savePlayer({
          id: req.body.id ? (asSafeId(req.body.id) ?? undefined) : undefined,
          clubId,
          name,
          nickname: asSafeString(req.body.nickname, 60),
          position: (req.body.position as PlayerPosition) ?? 'FWD',
          shirtNumber: shirtNumber !== null && Number.isFinite(shirtNumber) ? shirtNumber : null,
          nationality: asSafeString(req.body.nationality, 80),
          photoUrl: typeof req.body.photoUrl === 'string' ? req.body.photoUrl : null,
          goals: asSafeNonNegativeInt(req.body.goals),
          assists: asSafeNonNegativeInt(req.body.assists),
          gamesPlayed: asSafeNonNegativeInt(req.body.gamesPlayed),
          cleanSheets: asSafeNonNegativeInt(req.body.cleanSheets),
        });
        res.json(saved);
      } catch {
        res.status(500).json({ error: 'PLAYER_SAVE_FAILED' });
      }
    }
  );

  app.patch(
    '/api/players/:id/stats',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      if (
        !req.adminAccount ||
        (!hasPerm(req.adminAccount, 'manageStats') && !hasPerm(req.adminAccount, 'managePlayers'))
      ) {
        res.status(403).json({ error: 'FORBIDDEN' });
        return;
      }
      const id = asSafeId(req.params.id);
      if (!id || !isPlainRecord(req.body)) {
        res.status(400).json({ error: 'INVALID_INPUT' });
        return;
      }
      try {
        const saved = await store.updatePlayerStats(id, {
          goals: asSafeNonNegativeInt(req.body.goals),
          assists: asSafeNonNegativeInt(req.body.assists),
          gamesPlayed: asSafeNonNegativeInt(req.body.gamesPlayed),
          cleanSheets: asSafeNonNegativeInt(req.body.cleanSheets),
        });
        res.json(saved);
      } catch (err) {
        const code = err instanceof Error ? err.message : 'STATS_UPDATE_FAILED';
        res.status(mapErrorStatus(code)).json({ error: code });
      }
    }
  );

  app.delete(
    '/api/players/:id',
    requireAuth,
    requirePermission('managePlayers'),
    async (req: Request, res: Response) => {
      const id = asSafeId(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'INVALID_INPUT' });
        return;
      }
      await store.deletePlayer(id);
      res.json({ deleted: true });
    }
  );

  /* ==================== ADMINS RBAC MANAGEMENT ==================== */

  app.get('/api/admins', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    if (!req.adminAccount) {
      res.status(401).json({ error: 'UNAUTHORIZED' });
      return;
    }
    if (!hasPerm(req.adminAccount, 'manageAdmins')) {
      res.json([req.adminAccount]);
      return;
    }
    const list = await store.listPublicAdmins();
    res.json(list);
  });

  app.post(
    '/api/admins',
    requireAuth,
    requirePermission('manageAdmins'),
    async (req: Request, res: Response) => {
      try {
        if (!isPlainRecord(req.body)) {
          res.status(400).json({ error: 'INVALID_INPUT' });
          return;
        }
        const created = await store.createAdmin({
          username: asSafeString(req.body.username, 40),
          displayName: asSafeString(req.body.displayName, 80),
          password: typeof req.body.password === 'string' ? req.body.password : '',
          role: (req.body.role === 'super_admin' ? 'super_admin' : 'admin') as AdminRole,
          permissions: sanitizePermissions(req.body.permissions, {
            manageTheme: false,
            manageNews: true,
            manageClubs: true,
            managePlayers: true,
            manageStats: true,
            manageLinks: false,
            manageAdmins: false,
          }),
        });
        res.status(201).json(created);
      } catch (err) {
        const code = err instanceof Error ? err.message : 'ADMIN_CREATE_FAILED';
        res.status(mapErrorStatus(code)).json({ error: code });
      }
    }
  );

  app.patch(
    '/api/admins/me/password',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        if (!req.adminAccount || !isPlainRecord(req.body)) {
          res.status(400).json({ error: 'INVALID_INPUT' });
          return;
        }
        const currentPassword =
          typeof req.body.currentPassword === 'string' ? req.body.currentPassword : '';
        const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';
        const updated = await store.changeOwnPassword(
          req.adminAccount.id,
          currentPassword,
          newPassword
        );
        res.json(updated);
      } catch (err) {
        const code = err instanceof Error ? err.message : 'PASSWORD_UPDATE_FAILED';
        res.status(mapErrorStatus(code)).json({ error: code });
      }
    }
  );

  app.patch(
    '/api/admins/:id',
    requireAuth,
    requirePermission('manageAdmins'),
    async (req: Request, res: Response) => {
      const id = asSafeId(req.params.id);
      if (!id || !isPlainRecord(req.body)) {
        res.status(400).json({ error: 'INVALID_INPUT' });
        return;
      }
      try {
        const updated = await store.updateAdmin(id, {
          displayName:
            typeof req.body.displayName === 'string' ? req.body.displayName : undefined,
          role:
            req.body.role === 'super_admin' || req.body.role === 'admin'
              ? req.body.role
              : undefined,
          active: typeof req.body.active === 'boolean' ? req.body.active : undefined,
          permissions: isPlainRecord(req.body.permissions)
            ? sanitizePermissions(req.body.permissions, {
                manageTheme: false,
                manageNews: false,
                manageClubs: false,
                managePlayers: false,
                manageStats: false,
                manageLinks: false,
                manageAdmins: false,
              })
            : undefined,
          newPassword:
            typeof req.body.newPassword === 'string' ? req.body.newPassword : undefined,
        });
        res.json(updated);
      } catch (err) {
        const code = err instanceof Error ? err.message : 'ADMIN_UPDATE_FAILED';
        res.status(mapErrorStatus(code)).json({ error: code });
      }
    }
  );

  app.delete(
    '/api/admins/:id',
    requireAuth,
    requirePermission('manageAdmins'),
    async (req: Request, res: Response) => {
      const id = asSafeId(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'INVALID_INPUT' });
        return;
      }
      try {
        await store.deleteAdmin(id);
        res.json({ deleted: true });
      } catch (err) {
        const code = err instanceof Error ? err.message : 'ADMIN_DELETE_FAILED';
        res.status(mapErrorStatus(code)).json({ error: code });
      }
    }
  );

  /* ==================== BACKUP EXPORT / IMPORT ==================== */

  app.get('/api/backup/export', requireAuth, async (_req: AuthenticatedRequest, res: Response) => {
    const payload = await store.exportBackup();
    res.json(payload);
  });

  app.post('/api/backup/import', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    if (!req.adminAccount || req.adminAccount.role !== 'super_admin') {
      res.status(403).json({ error: 'FORBIDDEN' });
      return;
    }
    if (
      !isPlainRecord(req.body) ||
      !isPlainRecord(req.body.site_settings) ||
      !Array.isArray(req.body.news) ||
      !Array.isArray(req.body.clubs) ||
      !Array.isArray(req.body.players)
    ) {
      res.status(400).json({ error: 'INVALID_BACKUP' });
      return;
    }
    await store.importBackup(req.body as unknown as DatabaseBackup);
    res.json({ imported: true });
  });

  /* ==================== ROBLOX USER SYNC ==================== */

  app.get('/api/roblox/user/:username', async (req: Request, res: Response) => {
    const rawUsername = String(req.params.username || '').trim();
    if (!rawUsername) {
      res.status(400).json({ error: 'USERNAME_REQUIRED' });
      return;
    }
    try {
      const userRes = await fetch('https://users.roblox.com/v1/usernames/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernames: [rawUsername], excludeBannedUsers: false }),
      });
      if (!userRes.ok) {
        res.status(502).json({ error: 'ROBLOX_API_ERROR' });
        return;
      }
      const userData = (await userRes.json()) as {
        data?: Array<{ id: number; name: string; displayName: string }>;
      };
      const user = userData.data?.[0];
      if (!user) {
        res.status(404).json({ error: 'ROBLOX_USER_NOT_FOUND' });
        return;
      }

      let avatarUrl: string | null = null;
      const thumbRes = await fetch(
        `https://thumbnails.roblox.com/v1/users/avatar?userIds=${user.id}&size=420x420&format=Png&isCircular=false`,
      );
      if (thumbRes.ok) {
        const thumbData = (await thumbRes.json()) as {
          data?: Array<{ imageUrl?: string; state?: string }>;
        };
        avatarUrl = thumbData.data?.[0]?.imageUrl || null;
      }

      res.json({
        id: user.id,
        username: user.name,
        displayName: user.displayName,
        avatarUrl,
      });
    } catch {
      res.status(502).json({ error: 'ROBLOX_SYNC_FAILED' });
    }
  });

  return app;
}
