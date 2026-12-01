import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ApiError, wfclApi } from '../services/wfclApi';
import type {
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
} from '../types/wfcl';

const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 'default',
  leagueName: 'Comunidade Brasileira de Futebol',
  leagueShortName: 'CBF',
  logoUrl: null,
  heroBannerUrl: null,
  heroTitle: 'COMUNIDADE BRASILEIRA DE FUTEBOL',
  heroSubtitle:
    'Portal oficial de notícias, comunicados da confederação, estatísticas oficiais e clubes filiados da temporada.',
  heroBadge: 'TEMPORADA OFICIAL CBF',
  theme: {
    primaryPink: '#FACC15',
    secondaryPurple: '#002776',
    accentBlue: '#10B981',
    bgBase: '#060A12',
    surfaceColor: '#0B1220',
    displayFont: 'Barlow Condensed',
    bodyFont: 'Plus Jakarta Sans',
    neonIntensity: 45,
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
    'Comunidade Brasileira de Futebol (CBF) — Portal oficial da confederação.',
  updatedAt: new Date(0).toISOString(),
};

interface WfclContextValue {
  isReady: boolean;
  error: string | null;
  needsAdminSetup: boolean;
  settings: SiteSettings;
  news: NewsItem[];
  clubs: Club[];
  players: Player[];
  admins: PublicAdminAccount[];
  currentAdmin: PublicAdminAccount | null;
  refreshAll: () => Promise<void>;
  setupFirstAdmin: (input: {
    username: string;
    displayName: string;
    password: string;
  }) => Promise<PublicAdminAccount>;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  hasPermission: (key: keyof AdminPermissions) => boolean;
  updateSettings: (patch: Partial<Omit<SiteSettings, 'id'>>) => Promise<SiteSettings>;
  resetThemeToDefault: () => Promise<SiteSettings>;
  saveNews: (input: {
    id?: string;
    title: string;
    summary: string;
    content: string;
    category: NewsCategory;
    featured: boolean;
    coverImageUrl: string | null;
    authorName: string;
  }) => Promise<NewsItem>;
  deleteNews: (id: string) => Promise<void>;
  saveClub: (input: {
    id?: string;
    name: string;
    shortCode: string;
    country: string;
    countryCode: string;
    crestUrl: string | null;
    managerName: string;
    managerPhotoUrl: string | null;
    foundedInfo: string;
  }) => Promise<Club>;
  deleteClub: (id: string) => Promise<void>;
  savePlayer: (input: {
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
  }) => Promise<Player>;
  updatePlayerStats: (
    id: string,
    stats: { goals: number; assists: number; gamesPlayed: number; cleanSheets: number }
  ) => Promise<Player>;
  deletePlayer: (id: string) => Promise<void>;
  createAdmin: (input: {
    username: string;
    displayName: string;
    password: string;
    role: AdminRole;
    permissions: AdminPermissions;
  }) => Promise<PublicAdminAccount>;
  updateAdmin: (
    id: string,
    patch: {
      displayName?: string;
      role?: AdminRole;
      permissions?: AdminPermissions;
      active?: boolean;
      newPassword?: string;
    }
  ) => Promise<PublicAdminAccount>;
  changeOwnPassword: (currentPassword: string, newPassword: string) => Promise<PublicAdminAccount>;
  deleteAdmin: (id: string) => Promise<void>;
  exportBackup: () => Promise<DatabaseBackup>;
  importBackup: (backup: DatabaseBackup) => Promise<void>;
}

const WfclContext = createContext<WfclContextValue | null>(null);

function applyThemeCssVariables(settings: SiteSettings): void {
  const root = document.documentElement;
  const { theme } = settings;
  root.style.setProperty('--wfcl-accent', theme.primaryPink);
  root.style.setProperty('--wfcl-accent-warm', theme.accentBlue || '#10B981');
  root.style.setProperty('--wfcl-bg', theme.bgBase || '#060A12');
  root.style.setProperty('--wfcl-surface', theme.surfaceColor || '#0B1220');
  root.style.setProperty('--wfcl-font-display', `'${theme.displayFont}', sans-serif`);
  root.style.setProperty('--wfcl-font-body', `'${theme.bodyFont}', sans-serif`);
  document.title = `${settings.leagueShortName} — ${settings.leagueName}`;
}

export function WfclProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [admins, setAdmins] = useState<PublicAdminAccount[]>([]);
  const [currentAdmin, setCurrentAdmin] = useState<PublicAdminAccount | null>(null);

  // Bearer token kept strictly in JS/React memory (never persisted to localStorage/sessionStorage)
  const authTokenRef = useRef<string | null>(null);

  const clearSession = useCallback(() => {
    authTokenRef.current = null;
    setCurrentAdmin(null);
    setAdmins([]);
  }, []);

  const requireToken = useCallback((): string => {
    const token = authTokenRef.current;
    if (!token) {
      throw new Error('FORBIDDEN');
    }
    return token;
  }, []);

  const handleAuthError = useCallback(
    (err: unknown): never => {
      if (err instanceof ApiError && err.status === 401) {
        clearSession();
      }
      throw err;
    },
    [clearSession]
  );

  const loadAll = useCallback(async () => {
    const data = await wfclApi.getBootstrap();
    setSettings(data.settings);
    setNews(data.news);
    setClubs(data.clubs);
    setPlayers(data.players);
    setNeedsAdminSetup(data.needsAdminSetup);
    applyThemeCssVariables(data.settings);

    const token = authTokenRef.current;
    if (token) {
      try {
        const list = await wfclApi.listAdmins(token);
        setAdmins(list);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          clearSession();
        }
      }
    }
  }, [clearSession]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await loadAll();
        if (active) {
          setIsReady(true);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Database initialization error.');
          setIsReady(true);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [loadAll]);

  useEffect(() => {
    applyThemeCssVariables(settings);
  }, [settings]);

  const hasPermission = useCallback(
    (key: keyof AdminPermissions): boolean => {
      if (!currentAdmin || !currentAdmin.active) {
        return false;
      }
      if (currentAdmin.role === 'super_admin') {
        return true;
      }
      return Boolean(currentAdmin.permissions[key]);
    },
    [currentAdmin]
  );

  const assertPermission = useCallback(
    (key: keyof AdminPermissions) => {
      if (!hasPermission(key)) {
        throw new Error('FORBIDDEN');
      }
    },
    [hasPermission]
  );

  const setupFirstAdmin = useCallback(
    async (input: {
      username: string;
      displayName: string;
      password: string;
    }): Promise<PublicAdminAccount> => {
      const { token, admin } = await wfclApi.setupFirstAdmin(input);
      authTokenRef.current = token;
      setCurrentAdmin(admin);
      setNeedsAdminSetup(false);
      const list = await wfclApi.listAdmins(token);
      setAdmins(list);
      return admin;
    },
    []
  );

  const login = useCallback(async (username: string, password: string): Promise<boolean> => {
    try {
      const { token, admin } = await wfclApi.login(username, password);
      authTokenRef.current = token;
      setCurrentAdmin(admin);
      setNeedsAdminSetup(false);
      const list = await wfclApi.listAdmins(token);
      setAdmins(list);
      return true;
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        return false;
      }
      throw err;
    }
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const updateSettings = useCallback(
    async (patch: Partial<Omit<SiteSettings, 'id'>>): Promise<SiteSettings> => {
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

      if (touchesLinks && !hasPermission('manageLinks') && !hasPermission('manageTheme')) {
        throw new Error('FORBIDDEN');
      }
      if (touchesTheme && !hasPermission('manageTheme') && !hasPermission('manageLinks')) {
        throw new Error('FORBIDDEN');
      }

      try {
        const saved = await wfclApi.updateSettings(requireToken(), patch);
        setSettings(saved);
        applyThemeCssVariables(saved);
        return saved;
      } catch (err) {
        return handleAuthError(err);
      }
    },
    [hasPermission, requireToken, handleAuthError]
  );

  const resetThemeToDefault = useCallback(async (): Promise<SiteSettings> => {
    assertPermission('manageTheme');
    try {
      const saved = await wfclApi.updateSettings(requireToken(), {
        theme: { ...DEFAULT_SITE_SETTINGS.theme },
      });
      setSettings(saved);
      applyThemeCssVariables(saved);
      return saved;
    } catch (err) {
      return handleAuthError(err);
    }
  }, [assertPermission, requireToken, handleAuthError]);

  const saveNews = useCallback(
    async (input: {
      id?: string;
      title: string;
      summary: string;
      content: string;
      category: NewsCategory;
      featured: boolean;
      coverImageUrl: string | null;
      authorName: string;
    }): Promise<NewsItem> => {
      assertPermission('manageNews');
      try {
        const saved = await wfclApi.saveNews(requireToken(), input);
        const data = await wfclApi.getBootstrap();
        setNews(data.news);
        return saved;
      } catch (err) {
        return handleAuthError(err);
      }
    },
    [assertPermission, requireToken, handleAuthError]
  );

  const deleteNews = useCallback(
    async (id: string): Promise<void> => {
      assertPermission('manageNews');
      try {
        await wfclApi.deleteNews(requireToken(), id);
        setNews((prev) => prev.filter((item) => item.id !== id));
      } catch (err) {
        handleAuthError(err);
      }
    },
    [assertPermission, requireToken, handleAuthError]
  );

  const saveClub = useCallback(
    async (input: {
      id?: string;
      name: string;
      shortCode: string;
      country: string;
      countryCode: string;
      crestUrl: string | null;
      managerName: string;
      managerPhotoUrl: string | null;
      foundedInfo: string;
    }): Promise<Club> => {
      assertPermission('manageClubs');
      try {
        const saved = await wfclApi.saveClub(requireToken(), input);
        const data = await wfclApi.getBootstrap();
        setClubs(data.clubs);
        return saved;
      } catch (err) {
        return handleAuthError(err);
      }
    },
    [assertPermission, requireToken, handleAuthError]
  );

  const deleteClub = useCallback(
    async (id: string): Promise<void> => {
      assertPermission('manageClubs');
      try {
        await wfclApi.deleteClub(requireToken(), id);
        setClubs((prev) => prev.filter((c) => c.id !== id));
        setPlayers((prev) => prev.filter((p) => p.clubId !== id));
      } catch (err) {
        handleAuthError(err);
      }
    },
    [assertPermission, requireToken, handleAuthError]
  );

  const savePlayer = useCallback(
    async (input: {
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
    }): Promise<Player> => {
      assertPermission('managePlayers');
      try {
        const saved = await wfclApi.savePlayer(requireToken(), input);
        const data = await wfclApi.getBootstrap();
        setPlayers(data.players);
        return saved;
      } catch (err) {
        return handleAuthError(err);
      }
    },
    [assertPermission, requireToken, handleAuthError]
  );

  const updatePlayerStats = useCallback(
    async (
      id: string,
      stats: { goals: number; assists: number; gamesPlayed: number; cleanSheets: number }
    ): Promise<Player> => {
      if (!hasPermission('manageStats') && !hasPermission('managePlayers')) {
        throw new Error('FORBIDDEN');
      }
      try {
        const saved = await wfclApi.updatePlayerStats(requireToken(), id, stats);
        setPlayers((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
        return saved;
      } catch (err) {
        return handleAuthError(err);
      }
    },
    [hasPermission, requireToken, handleAuthError]
  );

  const deletePlayer = useCallback(
    async (id: string): Promise<void> => {
      assertPermission('managePlayers');
      try {
        await wfclApi.deletePlayer(requireToken(), id);
        setPlayers((prev) => prev.filter((p) => p.id !== id));
      } catch (err) {
        handleAuthError(err);
      }
    },
    [assertPermission, requireToken, handleAuthError]
  );

  const createAdmin = useCallback(
    async (input: {
      username: string;
      displayName: string;
      password: string;
      role: AdminRole;
      permissions: AdminPermissions;
    }): Promise<PublicAdminAccount> => {
      assertPermission('manageAdmins');
      try {
        const token = requireToken();
        const created = await wfclApi.createAdmin(token, input);
        const list = await wfclApi.listAdmins(token);
        setAdmins(list);
        return created;
      } catch (err) {
        return handleAuthError(err);
      }
    },
    [assertPermission, requireToken, handleAuthError]
  );

  const updateAdmin = useCallback(
    async (
      id: string,
      patch: {
        displayName?: string;
        role?: AdminRole;
        permissions?: AdminPermissions;
        active?: boolean;
        newPassword?: string;
      }
    ): Promise<PublicAdminAccount> => {
      assertPermission('manageAdmins');
      try {
        const token = requireToken();
        const updated = await wfclApi.updateAdmin(token, id, patch);
        if (currentAdmin?.id === updated.id && !updated.active) {
          clearSession();
          return updated;
        }
        const list = await wfclApi.listAdmins(token);
        setAdmins(list);
        if (currentAdmin?.id === updated.id) {
          setCurrentAdmin(updated);
        }
        return updated;
      } catch (err) {
        return handleAuthError(err);
      }
    },
    [assertPermission, requireToken, currentAdmin, clearSession, handleAuthError]
  );

  const changeOwnPassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<PublicAdminAccount> => {
      if (!currentAdmin) {
        throw new Error('FORBIDDEN');
      }
      try {
        const token = requireToken();
        const updated = await wfclApi.changeOwnPassword(token, currentPassword, newPassword);
        setCurrentAdmin(updated);
        const list = await wfclApi.listAdmins(token);
        setAdmins(list);
        return updated;
      } catch (err) {
        if (err instanceof ApiError && err.code === 'INVALID_CURRENT_PASSWORD') {
          throw err;
        }
        return handleAuthError(err);
      }
    },
    [currentAdmin, requireToken, handleAuthError]
  );

  const deleteAdmin = useCallback(
    async (id: string): Promise<void> => {
      assertPermission('manageAdmins');
      try {
        const token = requireToken();
        await wfclApi.deleteAdmin(token, id);
        if (currentAdmin?.id === id) {
          clearSession();
          return;
        }
        const list = await wfclApi.listAdmins(token);
        setAdmins(list);
      } catch (err) {
        handleAuthError(err);
      }
    },
    [assertPermission, requireToken, currentAdmin, clearSession, handleAuthError]
  );

  const exportBackup = useCallback(async (): Promise<DatabaseBackup> => {
    if (!currentAdmin) {
      throw new Error('FORBIDDEN');
    }
    try {
      return await wfclApi.exportBackup(requireToken());
    } catch (err) {
      return handleAuthError(err);
    }
  }, [currentAdmin, requireToken, handleAuthError]);

  const importBackup = useCallback(
    async (backup: DatabaseBackup): Promise<void> => {
      if (!currentAdmin || currentAdmin.role !== 'super_admin') {
        throw new Error('FORBIDDEN');
      }
      try {
        await wfclApi.importBackup(requireToken(), backup);
        await loadAll();
      } catch (err) {
        handleAuthError(err);
      }
    },
    [currentAdmin, requireToken, loadAll, handleAuthError]
  );

  const value = useMemo<WfclContextValue>(
    () => ({
      isReady,
      error,
      needsAdminSetup,
      settings,
      news,
      clubs,
      players,
      admins,
      currentAdmin,
      refreshAll: loadAll,
      setupFirstAdmin,
      login,
      logout,
      hasPermission,
      updateSettings,
      resetThemeToDefault,
      saveNews,
      deleteNews,
      saveClub,
      deleteClub,
      savePlayer,
      updatePlayerStats,
      deletePlayer,
      createAdmin,
      updateAdmin,
      changeOwnPassword,
      deleteAdmin,
      exportBackup,
      importBackup,
    }),
    [
      isReady,
      error,
      needsAdminSetup,
      settings,
      news,
      clubs,
      players,
      admins,
      currentAdmin,
      loadAll,
      setupFirstAdmin,
      login,
      logout,
      hasPermission,
      updateSettings,
      resetThemeToDefault,
      saveNews,
      deleteNews,
      saveClub,
      deleteClub,
      savePlayer,
      updatePlayerStats,
      deletePlayer,
      createAdmin,
      updateAdmin,
      changeOwnPassword,
      deleteAdmin,
      exportBackup,
      importBackup,
    ]
  );

  return <WfclContext.Provider value={value}>{children}</WfclContext.Provider>;
}

export function useWfcl(): WfclContextValue {
  const ctx = useContext(WfclContext);
  if (!ctx) {
    throw new Error('useWfcl must be used within WfclProvider');
  }
  return ctx;
}
